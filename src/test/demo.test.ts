import { describe, expect, it } from "vitest";
import { advanceTask, buildPlan, initialTasks, progress } from "@/lib/demo";
describe("demo action plans", () => {
  it("organizes a user goal into five steps in English", () => {
    const plan = buildPlan("Learn Arabic", "en");
    expect(plan).toHaveLength(5);
    expect(plan[0]).toContain("Learn Arabic");
  });
  it("provides Arabic steps incorporating the user goal", () => {
    const plan = buildPlan("تعلم الإنجليزية", "ar");
    expect(plan).toHaveLength(5);
    expect(plan[0]).toContain("تعلم الإنجليزية");
    expect(plan[1]).toBe("اجمع المعلومات والموارد اللازمة.");
  });
  it("tracks completed steps as a percentage", () => {
    const task = initialTasks[0]!;
    expect(progress(task)).toBe(60);
    expect(progress(advanceTask(task))).toBe(80);
  });
  it("caps progress at the number of steps", () => {
    const task = initialTasks[0]!;
    const done = { ...task, done: task.steps.length };
    expect(advanceTask(done).done).toBe(5);
    expect(progress(advanceTask(done))).toBe(100);
  });
});
