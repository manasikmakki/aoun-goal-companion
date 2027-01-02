import { describe, expect, it, vi } from "vitest";

vi.mock("@lovable.dev/vite-tanstack-config", () => ({
  defineConfig: (options: Record<string, unknown>) => options,
}));

import config from "../../vite.config";

describe("preview public connection configuration", () => {
  it("keeps the supported static configuration and managed public environment injection", () => {
    expect(config).toMatchObject({
      nitro: { preset: "vercel" },
      tanstackStart: { server: { entry: "server" } },
    });
    expect(config).not.toHaveProperty("envDefine", false);
  });

  it("does not embed server-only credentials through custom browser definitions", () => {
    expect(config).not.toHaveProperty("vite.define");
    expect(JSON.stringify(config)).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(JSON.stringify(config)).not.toContain("LOVABLE_API_KEY");
  });
});
