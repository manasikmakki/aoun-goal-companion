import { describe, expect, it, vi } from "vitest";
const fixtures = vi.hoisted(() => ({ env: {} as Record<string, string> }));
vi.mock("vite", () => ({ loadEnv: () => fixtures.env }));
vi.mock("@lovable.dev/vite-tanstack-config", () => ({
  defineConfig: (options: { vite: { define: Record<string, string> } }) => () => options.vite,
}));
import config from "../../vite.config";
function publicDefinitions(env: Record<string, string>) {
  fixtures.env = env;
  return config({ mode: "development", command: "serve" }) as unknown as {
    define: Record<string, string>;
  };
}
describe("preview public connection configuration", () => {
  it("makes configured public bindings available when only server-named bindings exist", () => {
    const result = publicDefinitions({
      SUPABASE_URL: "https://cloud.example.invalid",
      SUPABASE_PUBLISHABLE_KEY: "sb_publishable_isolated",
      LOVABLE_API_KEY: "private-ai-isolated",
      SUPABASE_SERVICE_ROLE_KEY: "private-admin-isolated",
    });
    expect(result.define["import.meta.env.VITE_SUPABASE_URL"]).toBe('"https://cloud.example.invalid"');
    expect(result.define["import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY"]).toBe('"sb_publishable_isolated"');
    expect(Object.keys(result.define)).toHaveLength(4);
    expect(JSON.stringify(result)).not.toContain("private-");
  });
  it("preserves explicit browser bindings instead of replacing them with runtime addresses", () => {
    const result = publicDefinitions({
      VITE_SUPABASE_URL: "https://public.example.invalid",
      VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_browser",
      SUPABASE_URL: "http://runtime.invalid",
      SUPABASE_PUBLISHABLE_KEY: "sb_publishable_runtime",
    });
    expect(result.define["import.meta.env.VITE_SUPABASE_URL"]).toBe('"https://public.example.invalid"');
    expect(result.define["import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY"]).toBe('"sb_publishable_browser"');
  });
});
