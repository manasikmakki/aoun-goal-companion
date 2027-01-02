// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only; explicitly targeted at Vercel below), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv, type ConfigEnv } from "vite";

export default (configEnv: ConfigEnv) => {
  // Only these two public bindings may be embedded in browser bundles.
  // Server secrets alone are not available to a browser, including previews.
  const env = loadEnv(configEnv.mode, process.cwd(), "");
  const publicUrl = env["VITE_SUPABASE_URL"] || env["SUPABASE_URL"];
  const publicKey = env["VITE_SUPABASE_PUBLISHABLE_KEY"] || env["SUPABASE_PUBLISHABLE_KEY"];
  return defineConfig({
    vite: {
      define: {
        ...(publicUrl
          ? {
              "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(publicUrl),
              "process.env.SUPABASE_URL": JSON.stringify(publicUrl),
            }
          : {}),
        ...(publicKey
          ? {
              "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(publicKey),
              "process.env.SUPABASE_PUBLISHABLE_KEY": JSON.stringify(publicKey),
            }
          : {}),
      },
    },
    nitro: { preset: "vercel" },
    tanstackStart: {
      // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
      // nitro/vite builds from this
      server: { entry: "server" },
    },
  })(configEnv);
};
