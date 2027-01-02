import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider, onlineManager } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentType, ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
const fixtures = vi.hoisted(() => ({
  owner: "A" as string | null,
  ask: vi.fn(),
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
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  useRouter: () => router,
  useHydrated: () => true,
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/lib/ai.functions", () => ({ askAoun: fixtures.ask }));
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
import { Route as AssistantRoute } from "@/routes/assistant";
import { TaskCard } from "@/components/task-card";
import type { Task } from "@/lib/demo";
const Assistant = AssistantRoute.options.component as ComponentType;
const plan = {
  title: "Evening study",
  titleAr: "دراسة مسائية",
  steps: ["Study 15 minutes", "Review notes"],
  stepsAr: ["ادرس ١٥ دقيقة", "راجع الملاحظات"],
};
function TaskPanel() {
  const { tasks } = useAoun();
  return (
    <>
      {tasks.map((task) => (
        <TaskCard key={`${task.starter ? "starter" : "saved"}-${task.id}`} task={task} detailed />
      ))}
    </>
  );
}
function mountFlow() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const view = render(
    <QueryClientProvider client={client}>
      <AounProvider>
        <Assistant />
        <TaskPanel />
      </AounProvider>
    </QueryClientProvider>,
  );
  return { ...view, client };
}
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
  onlineManager.setOnline(true);
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: () => {},
  });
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
  fixtures.list.mockReset();
  fixtures.save.mockReset();
  fixtures.update.mockReset();
  fixtures.ask.mockReset();
  fixtures.list.mockResolvedValue([]);
});
afterEach(() => vi.unstubAllEnvs());
describe("account restoration and failure handling with isolated sessions", () => {
  it("keeps guest progress available when browser account settings are absent", async () => {
    fixtures.owner = null;
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    const app = mount();
    await waitFor(() => expect(app.result.current.authReady).toBe(true));
    expect(app.result.current.authAvailable).toBe(false);
    expect(app.result.current.user).toBeNull();
    await waitFor(() => expect(app.result.current.tasks.find((t) => t.id === 4)?.done).toBe(2));
    expect(fixtures.readGuest).toHaveBeenCalledOnce();
    expect(fixtures.readAccount).not.toHaveBeenCalled();
    expect(fixtures.listener).toBeNull();
    app.unmount();
    app.client.clear();
  });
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
  it("queues progress and task saves while offline and resumes them after reconnecting", async () => {
    const app = mount();
    await waitFor(() => expect(app.result.current.tasks.find((t) => t.id === 4)?.done).toBe(1));
    fixtures.save.mockResolvedValue({ saved: true, ownerId: "A" });
    onlineManager.setOnline(false);

    let progressSave!: Promise<unknown>;
    let taskSave!: Promise<unknown>;
    await act(async () => {
      progressSave = app.result.current.browserMutation.mutateAsync({
        data: { taskId: 4, expectedDone: 1 },
      });
      taskSave = app.result.current.saveMutation.mutateAsync({
        data: { plan, sourceKey: "queued" },
      });
    });
    await waitFor(() => {
      expect(app.result.current.browserMutation.isPaused).toBe(true);
      expect(app.result.current.saveMutation.isPaused).toBe(true);
    });
    expect(fixtures.advanceAccount).not.toHaveBeenCalled();
    expect(fixtures.save).not.toHaveBeenCalled();

    await act(async () => {
      onlineManager.setOnline(true);
      await Promise.all([progressSave, taskSave]);
    });
    expect(fixtures.advanceAccount).toHaveBeenCalledOnce();
    expect(fixtures.save).toHaveBeenCalledOnce();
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

describe("isolated account task and AI interactions", () => {
  it("saves a personalized plan, edits and completes it, and restores it in an independent session", async () => {
    const records = new Map<string, Task[]>();
    fixtures.ask.mockResolvedValue({
      ok: true,
      reply: "A plan for your 15-minute evenings.",
      plan,
      requestId: "isolated-plan",
    });
    fixtures.list.mockImplementation(async () =>
      structuredClone(records.get(fixtures.owner ?? "") ?? []),
    );
    fixtures.save.mockImplementation(
      async ({ data }: { data: { plan: typeof plan; sourceKey: string } }) => {
        const owner = fixtures.owner ?? "";
        const tasks = records.get(owner) ?? [];
        if (!tasks.some((t) => t.sourceKey === data.sourceKey))
          tasks.push({
            id: 10,
            ...data.plan,
            category: "Personal goal",
            categoryAr: "هدف شخصي",
            due: "Anytime",
            dueAr: "أي وقت",
            done: 0,
            sourceKey: data.sourceKey,
          });
        records.set(owner, tasks);
        return { saved: true, ownerId: owner };
      },
    );
    fixtures.update.mockImplementation(
      async ({
        data,
      }: {
        data: { action: string; id: number; title?: string; due?: string; expectedDone?: number };
      }) => {
        const owner = fixtures.owner ?? "";
        const task = records.get(owner)?.find((t) => t.id === data.id);
        if (!task) throw new Error("Unavailable");
        if (data.action === "edit") {
          task.title = data.title ?? task.title;
          task.due = data.due ?? task.due;
        } else if (task.done === data.expectedDone)
          task.done = Math.min(task.steps.length, task.done + 1);
        return { updated: true, ownerId: owner };
      },
    );
    const first = mountFlow();
    await waitFor(() => expect(screen.getByLabelText("Message AOUN")).toBeEnabled());
    fireEvent.change(screen.getByLabelText("Message AOUN"), {
      target: { value: "I can study 15 minutes each evening." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await screen.findByText("A plan for your 15-minute evenings.");
    expect(fixtures.ask.mock.calls[0]?.[0]).toMatchObject({
      data: {
        lang: "en",
        messages: [{ role: "user", text: "I can study 15 minutes each evening." }],
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add plan to My Tasks" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Added to My Tasks" })).toBeDisabled(),
    );
    const card = screen.getByRole("heading", { name: "Evening study" }).closest("article")!;
    fireEvent.click(within(card).getByRole("button", { name: "Edit task" }));
    fireEvent.change(within(card).getByLabelText("Task title"), {
      target: { value: "My evening practice" },
    });
    fireEvent.click(within(card).getByRole("button", { name: "Save changes" }));
    await screen.findByRole("heading", { name: "My evening practice" });
    for (const percent of [50, 100]) {
      fireEvent.click(within(card).getByRole("button", { name: "Complete next step" }));
      await waitFor(() =>
        expect(within(card).getByRole("progressbar")).toHaveAttribute(
          "aria-valuenow",
          String(percent),
        ),
      );
      await waitFor(() => expect(fixtures.update).toHaveBeenCalledTimes(percent === 50 ? 2 : 3));
    }
    await waitFor(() =>
      expect(within(card).getByRole("button", { name: "Task completed" })).toBeDisabled(),
    );
    first.unmount();
    first.client.clear();
    const second = mountFlow();
    const restored = (await screen.findByRole("heading", { name: "My evening practice" })).closest(
      "article",
    )!;
    expect(within(restored).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    expect(records.get("B")).toBeUndefined();
    second.unmount();
    second.client.clear();
  });
  it("ends AI loading and preserves the message when the connection is offline", async () => {
    fixtures.ask.mockRejectedValue(new Error("Isolated offline"));
    const app = mountFlow();
    await waitFor(() => expect(screen.getByLabelText("Message AOUN")).toBeEnabled());
    onlineManager.setOnline(false);
    fireEvent.change(screen.getByLabelText("Message AOUN"), {
      target: { value: "My goal must not be lost." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    try {
      await waitFor(() => expect(fixtures.ask).toHaveBeenCalledOnce());
      expect(await screen.findByRole("alert")).toHaveTextContent("Your message is preserved");
      expect(screen.getByLabelText("Message AOUN")).toHaveValue("My goal must not be lost.");
      expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled();
    } finally {
      onlineManager.setOnline(true);
      app.unmount();
      app.client.clear();
    }
  });
  it("continues loading saved tasks when a server page is shorter than 50 rows", async () => {
    const task: Task = {
      id: 10,
      ...plan,
      category: "Goal",
      categoryAr: "هدف",
      due: "Today",
      dueAr: "اليوم",
      done: 0,
    };
    fixtures.list.mockImplementation(async ({ data }: { data: { offset: number } }) =>
      data.offset === 0 ? [task] : data.offset === 1 ? [{ ...task, id: 11 }] : [],
    );
    const app = mount();
    await waitFor(() => expect(app.result.current.tasks.some((t) => !t.starter)).toBe(true));
    await waitFor(() => expect(app.result.current.taskQuery.isFetching).toBe(false));
    expect(app.result.current.taskQuery.hasNextPage).toBe(true);
    await act(async () => {
      await app.result.current.taskQuery.fetchNextPage();
    });
    await waitFor(() => expect(app.result.current.tasks.filter((t) => !t.starter)).toHaveLength(2));
    await act(async () => {
      await app.result.current.taskQuery.fetchNextPage();
    });
    await waitFor(() => expect(app.result.current.taskQuery.hasNextPage).toBe(false));
    app.unmount();
    app.client.clear();
  });
});
