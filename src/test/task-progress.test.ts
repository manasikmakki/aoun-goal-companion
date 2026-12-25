import { describe, expect, it } from "vitest";
import { initialTasks, advanceTask, progress } from "@/lib/demo";
import { aiOutputSchema, aiErrorText, chatInputSchema } from "@/lib/ai-schema";
describe("starter progress", () => {
  it.each(initialTasks)("advances $title and calculates progress", (task) => {
    const next = advanceTask(task);
    expect(next.done).toBe(task.done + 1);
    expect(progress(next)).toBe(Math.round(((task.done + 1) / task.steps.length) * 100));
  });
  it.each(initialTasks)("completes $title at 100% without exceeding its steps", (task) => {
    let next = task;
    for (let i = 0; i < task.steps.length + 2; i++) next = advanceTask(next);
    expect(next.done).toBe(task.steps.length);
    expect(progress(next)).toBe(100);
  });
  it("keeps all four required sections", () => {
    expect(initialTasks.map((t) => t.title)).toEqual([
      "Plan a weekend getaway",
      "Build a healthier routine",
      "Organize monthly finances",
      "Daily Planner",
    ]);
  });
});
describe("personalized AI contracts", () => {
  it("rejects unequal bilingual steps", () => {
    expect(
      aiOutputSchema.safeParse({
        reply: "Here is your plan",
        plan: {
          title: "Walk daily",
          titleAr: "المشي يومياً",
          steps: ["Walk"],
          stepsAr: ["امش", "استرح"],
        },
      }).success,
    ).toBe(false);
  });
  it("requires a user message before inference", () => {
    expect(
      chatInputSchema.safeParse({ lang: "en", messages: [{ role: "assistant", text: "Hello" }] })
        .success,
    ).toBe(false);
  });
  it("gives a specific credit recovery message in both languages", () => {
    expect(aiErrorText("payment_required", "en")).toContain("credits");
    expect(aiErrorText("payment_required", "ar")).toContain("رصيد");
  });
});
