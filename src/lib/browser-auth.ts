import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type BrowserAuth = SupabaseClient["auth"];

export function hasBrowserAuthConfig() {
  return Boolean(
    import.meta.env["VITE_SUPABASE_URL"] && import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"],
  );
}

export function getBrowserAuth(): BrowserAuth | null {
  if (!hasBrowserAuthConfig()) return null;
  try {
    return supabase.auth;
  } catch {
    return null;
  }
}
