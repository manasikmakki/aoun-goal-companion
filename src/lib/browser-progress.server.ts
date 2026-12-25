import { getCookie, setCookie } from "@tanstack/react-start/server";
async function browserKey(create: boolean) {
  let token = getCookie("aoun-browser-progress-v1");
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    if (!create) return null;
    token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    setCookie("aoun-browser-progress-v1", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      partitioned: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
export async function readProgress() {
  const key = await browserKey(true);
  if (!key) throw new Error("Could not initialize progress storage.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("browser_task_progress")
    .select("task_id,done")
    .eq("browser_key", key);
  if (error) throw new Error("Could not load task progress.");
  return data ?? [];
}
export async function advanceProgress(data: { taskId: number; expectedDone: number }) {
  const key = await browserKey(false);
  if (!key) throw new Error("Refresh to initialize private progress storage.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: done, error } = await supabaseAdmin.rpc("advance_browser_task", {
    p_browser_key: key,
    p_task_id: data.taskId,
    p_expected_done: data.expectedDone,
  });
  if (error) throw new Error("Could not save task progress.");
  return { taskId: data.taskId, done };
}
