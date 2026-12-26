import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
const fixtures = vi.hoisted(() => ({
  owner: "A" as string | null,
  online: true,
  listener: null as null | ((event: string, session: { user: User } | null) => void),
  readAccount: vi.fn(),
  advanceAccount: vi.fn(),
  readGuest: vi.fn(),
  advanceGuest: vi.fn(),
  list: vi.fn(),
  save: vi.fn(),
  update: vi.fn(),
  accounts: new Map<string, number>(),
  guest: 2,
}));
function fakeUser(id: string): User {
  return {
    id,
    aud: "authenticated",
    app_metadata: {},
    user_metadata: {},
    created_at: "2026-01-01",
    email: `${id}@isolated.invalid`,
  };
}
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({ useRouter: () => router, useHydrated: () => true }));
const router = { invalidate: vi.fn() };
vi.mock("@/lib/account-progress.functions", () => ({
  readAccountProgress: fixtures.readAccount,
  advanceAccountProgress: fixtures.advanceAccount,
}));
vi.mock("@/lib/browser-progress.functions", () => ({
  readBrowserProgress: fixtures.readGuest,
  advanceBrowserProgress: fixtures.advanceGuest,
}));
vi.mock("@/lib/tasks.functions", () => ({
  listTasks: fixtures.list,
  saveTask: fixtures.save,
  updateTask: fixtures.update,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      onAuthStateChange: (listener: typeof fixtures.listener) => {
        fixtures.listener = listener;
        queueMicrotask(() =>
          listener?.("INITIAL_SESSION", fixtures.owner ? { user: fakeUser(fixtures.owner) } : null),
        );
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                fixtures.listener = null;
              },
            },
          },
        };
      },
      signOut: async () => {
        fixtures.owner = null;
        fixtures.listener?.("SIGNED_OUT", null);
        return { error: null };
      },
    },
  },
}));
import { AounProvider, useAoun } from "@/components/aoun-context";
function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const hook = renderHook(() => useAoun(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>
        <AounProvider>{children}</AounProvider>
      </QueryClientProvider>
    ),
  });
  return { ...hook, client };
}
beforeEach(() => {
  fixtures.owner = "A";
  fixtures.online = true;
  fixtures.guest = 2;
  fixtures.accounts = new Map([
    ["A", 1],
    ["B", 3],
  ]);
  vi.clearAllMocks();
  fixtures.readAccount.mockImplementation(async () => {
    if (!fixtures.online) throw new Error("Isolated offline");
    return [{ task_id: 4, done: fixtures.accounts.get(fixtures.owner ?? "") ?? 0 }];
  });
  fixtures.advanceAccount.mockImplementation(
    async ({ data }: { data: { taskId: number; expectedDone: number } }) => {
      if (!fixtures.online) throw new Error("Isolated offline");
      const owner = fixtures.owner ?? "";
      const current = fixtures.accounts.get(owner) ?? 0;
      const done = current === data.expectedDone ? Math.min(4, current + 1) : current;
      fixtures.accounts.set(owner, done);
      return { ownerId: owner, taskId: data.taskId, done };
    },
  );
  fixtures.readGuest.mockImplementation(async () => {
    if (!fixtures.online) throw new Error("Isolated offline");
    return [{ task_id: 4, done: fixtures.guest }];
  });
  fixtures.advanceGuest.mockImplementation(async () => ({ taskId: 4, done: ++fixtures.guest }));
  fixtures.list.mockResolvedValue([]);
});
describe("account restoration and failure handling with isolated sessions", () => {
  it("restores account progress in a second independent device context", async () => {
    const first = mount();
    await waitFor(() => expect(first.result.current.tasks.find((t) => t.id === 4)?.done).toBe(1));
    await act(async () => {
      await first.result.current.browserMutation.mutateAsync({
        data: { taskId: 4, expectedDone: 1 },
      });
    });
    await waitFor(() => expect(first.result.current.tasks.find((t) => t.id === 4)?.done).toBe(2));
    first.unmount();
    first.client.clear();
    const second = mount();
    await waitFor(() => expect(second.result.current.tasks.find((t) => t.id === 4)?.done).toBe(2));
    expect(fixtures.readGuest).not.toHaveBeenCalled();
    second.unmount();
    second.client.clear();
  });
  it("changes owners without showing another account’s cached progress", async () => {
    const app = mount();
    await waitFor(() => expect(app.result.current.tasks.find((t) => t.id === 4)?.done).toBe(1));
    act(() => {
      fixtures.owner = "B";
      fixtures.listener?.("SIGNED_IN", { user: fakeUser("B") });
    });
    expect(app.result.current.tasks.find((t) => t.id === 4)?.progressKnown).toBe(false);
    await waitFor(() => expect(app.result.current.tasks.find((t) => t.id === 4)?.done).toBe(3));
    expect(app.client.getQueryData(["account-progress", "A"])).toBeUndefined();
    app.unmount();
    app.client.clear();
  });
  it("keeps confirmed account progress during failed save and failed refresh", async () => {
    const app = mount();
    await waitFor(() => expect(app.result.current.tasks.find((t) => t.id === 4)?.done).toBe(1));
    fixtures.online = false;
    await act(async () => {
      await expect(
        app.result.current.browserMutation.mutateAsync({ data: { taskId: 4, expectedDone: 1 } }),
      ).rejects.toThrow("Isolated offline");
    });
    await waitFor(() => expect(app.result.current.browserMutation.isError).toBe(true));
    expect(app.result.current.tasks.find((t) => t.id === 4)?.done).toBe(1);
    expect(fixtures.accounts.get("A")).toBe(1);
    fixtures.online = true;
    await act(async () => {
      await app.result.current.progressQuery.refetch();
      await app.result.current.browserMutation.mutateAsync({
        data: { taskId: 4, expectedDone: 1 },
      });
    });
    await waitFor(() => expect(app.result.current.tasks.find((t) => t.id === 4)?.done).toBe(2));
    app.unmount();
    app.client.clear();
  });
  it("keeps guest progress separate after sign-out and never calls the account writer for guests", async () => {
    const app = mount();
    await waitFor(() => expect(app.result.current.tasks.find((t) => t.id === 4)?.done).toBe(1));
    await act(async () => {
      await app.result.current.signOut();
    });
    await waitFor(() => expect(app.result.current.tasks.find((t) => t.id === 4)?.done).toBe(2));
    await act(async () => {
      await app.result.current.browserMutation.mutateAsync({
        data: { taskId: 4, expectedDone: 2 },
      });
    });
    expect(fixtures.advanceAccount).not.toHaveBeenCalled();
    expect(fixtures.advanceGuest).toHaveBeenCalledOnce();
    expect(fixtures.accounts.get("A")).toBe(1);
    app.unmount();
    app.client.clear();
  });
});
