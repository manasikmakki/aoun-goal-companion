import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, ListTodo } from "lucide-react";
import { useAoun } from "@/components/aoun-context";
import { TaskCard } from "@/components/task-card";
export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "My Tasks — AOUN AI" },
      {
        name: "description",
        content: "Track your goals and complete your action plans one step at a time.",
      },
      { property: "og:title", content: "My Tasks — AOUN AI" },
      { property: "og:description", content: "A clearer overview of your goals and progress." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Tasks,
});
function Tasks() {
  const { t, tasks, compact } = useAoun();
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {t("SMALL STEPS. REAL MOMENTUM.", "خطوات صغيرة. تقدم حقيقي.")}
          </div>
          <h1>{t("Your plans in motion.", "خططك تتحقق.")}</h1>
          <p>{t("Complete each step and see your progress grow.", "أكمل كل خطوة وشاهد تقدمك.")}</p>
        </div>
        <Link to="/assistant" className="primary-button">
          <Plus size={17} />
          {t("Create a plan", "أنشئ خطة")}
        </Link>
      </div>
      <div className="demo-notice">
        <ListTodo size={17} />
        {t(
          "Demo tasks are kept for this session only. Refreshing resets your workspace.",
          "المهام التجريبية محفوظة خلال هذه الجلسة فقط. التحديث يعيد المساحة إلى حالتها الأولية.",
        )}
      </div>
      <div className={`task-grid detailed-grid ${compact ? "compact-grid" : ""}`}>
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} detailed />
        ))}
      </div>
    </>
  );
}
