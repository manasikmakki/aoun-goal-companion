import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const readAccountProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("account_task_progress")
      .select("task_id,done")
      .eq("user_id", context.userId)
      .order("task_id");
    if (error) throw new Error("Could not load account progress.");
    return data ?? [];
  });
export const advanceAccountProgress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      taskId: z.number().int().min(1).max(4),
      expectedDone: z.number().int().min(0).max(5),
    }),
  )
  .handler(async ({ data, context }) => {
    const { data: done, error } = await context.supabase.rpc("advance_account_task", {
      p_task_id: data.taskId,
      p_expected_done: data.expectedDone,
    });
    if (error) throw new Error("Could not save account progress.");
    return { taskId: data.taskId, done, ownerId: context.userId };
  });
