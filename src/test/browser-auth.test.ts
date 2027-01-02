import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fixtures = vi.hoisted(() => ({
  accesses: 0,
  throws: false,
  auth: { name: "isolated-auth" },
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    get auth() {
      fixtures.accesses += 1;
      if (fixtures.throws) throw new Error("isolated missing configuration");
      return fixtures.auth;
    },
  },
}));

import { getBrowserAuth, hasBrowserAuthConfig } from "@/lib/browser-auth";

beforeEach(() => {
  fixtures.accesses = 0;
  fixtures.throws = false;
});

afterEach(() => vi.unstubAllEnvs());

describe("browser account startup", () => {
  it("does not initialize account access when public settings are absent", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    expect(hasBrowserAuthConfig()).toBe(false);
    expect(getBrowserAuth()).toBeNull();
    expect(fixtures.accesses).toBe(0);
  });

  it("uses account access when both public settings are present", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://public.example.invalid");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_isolated");
    expect(hasBrowserAuthConfig()).toBe(true);
    expect(getBrowserAuth()).toBe(fixtures.auth);
    expect(fixtures.accesses).toBe(1);
  });

  it("contains an initialization failure instead of crashing the application", () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://public.example.invalid");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_isolated");
    fixtures.throws = true;
    expect(getBrowserAuth()).toBeNull();
    expect(fixtures.accesses).toBe(1);
  });
});
