import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { planSchema } from "./ai-schema";
export const listTasks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ offset: z.number().int().min(0).default(0) }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("tasks")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(data.offset, data.offset + 49);
    if (error) throw new Error("Could not load saved tasks.");
    return (rows ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      titleAr: r.title_ar,
      category: r.category,
      categoryAr: r.category_ar,
      steps: r.steps,
      stepsAr: r.steps_ar,
      done: r.done,
      due: r.due,
      dueAr: r.due_ar,
      sourceKey: r.source_key,
    }));
  });
export const saveTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ plan: planSchema, sourceKey: z.string().min(1).max(150) }))
  .handler(async ({ data, context }) => {
    const p = data.plan;
    const { error } = await context.supabase.from("tasks").upsert(
      {
        user_id: context.userId,
        title: p.title,
        title_ar: p.titleAr,
        steps: p.steps,
        steps_ar: p.stepsAr,
        source_key: data.sourceKey,
      },
      { onConflict: "user_id,source_key", ignoreDuplicates: true },
    );
    if (error) throw new Error("Could not save the plan. Please try again.");
    return { saved: true, ownerId: context.userId };
  });
export const taskUpdateSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("advance"),
    id: z.number().int().positive(),
    expectedDone: z.number().int().min(0),
  }),
  z.object({
    action: z.literal("edit"),
    id: z.number().int().positive(),
    title: z.string().trim().min(1).max(300),
    due: z.string().trim().min(1).max(100),
    lang: z.enum(["en", "ar"]),
  }),
]);
export const updateTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(taskUpdateSchema)
  .handler(async ({ data, context }) => {
    if (data.action === "advance") {
      const { data: task, error } = await context.supabase
        .from("tasks")
        .select("id,done,steps")
        .eq("id", data.id)
        .eq("user_id", context.userId)
        .single();
      if (error || !task) throw new Error("Task is unavailable.");
      if (task.done >= task.steps.length) return { updated: true, ownerId: context.userId };
      if (task.done !== data.expectedDone)
        throw new Error("This task changed. Refresh and try again.");
      const { data: row, error: writeError } = await context.supabase
        .from("tasks")
        .update({ done: task.done + 1 })
        .eq("id", task.id)
        .eq("user_id", context.userId)
        .eq("done", data.expectedDone)
        .select("id")
        .single();
      if (writeError || !row) throw new Error("Could not update this step. Refresh and try again.");
    } else {
      const fields =
        data.lang === "en"
          ? { title: data.title, due: data.due }
          : { title_ar: data.title, due_ar: data.due };
      const { data: row, error } = await context.supabase
        .from("tasks")
        .update(fields)
        .eq("id", data.id)
        .eq("user_id", context.userId)
        .select("id")
        .single();
      if (error || !row) throw new Error("Could not update this task.");
    }
    return { updated: true, ownerId: context.userId };
  });
