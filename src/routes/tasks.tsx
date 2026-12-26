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
  const { t, tasks, compact, user, taskQuery, progressQuery } = useAoun();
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
          user
            ? "Signed-in progress and plans are private to your account and restored on any device. Guest progress stays separate in this browser."
            : "Complete each step without signing in. Progress is saved privately for this browser and survives refresh. Internet is required.",
          user
            ? "التقدم والخطط خاصة بحسابك وتُستعاد على أي جهاز بعد الدخول. تقدم الزائر منفصل في هذا المتصفح."
            : "أكمل الخطوات دون تسجيل الدخول. التقدم محفوظ لهذا المتصفح ويبقى بعد التحديث. يلزم الإنترنت.",
        )}
      </div>
      {progressQuery.isPending && (
        <p role="status">{t("Loading saved progress…", "جارٍ تحميل التقدم المحفوظ…")}</p>
      )}
      {progressQuery.isError && (
        <div role="alert" className="error-text">
          {t(
            "Connection failed. Last confirmed progress is kept. If no progress has loaded, percentages wait for sync.",
            "تعذر الاتصال. التقدم المؤكد محفوظ. إذا لم يُحمّل التقدم، تنتظر النسب المزامنة.",
          )}{" "}
          <button className="outline-button" onClick={() => void progressQuery.refetch()}>
            {t("Try again", "حاول مرة أخرى")}
          </button>
        </div>
      )}
      {user && taskQuery.isPending && (
        <p role="status">{t("Loading your saved tasks…", "جارٍ تحميل مهامك المحفوظة…")}</p>
      )}
      {user && taskQuery.isError && (
        <div role="alert" className="error-text">
          {t("Could not load tasks.", "تعذر تحميل المهام.")}{" "}
          <button className="outline-button" onClick={() => void taskQuery.refetch()}>
            {t("Try again", "حاول مرة أخرى")}
          </button>
        </div>
      )}
      {user && !taskQuery.isPending && !taskQuery.isError && tasks.length === 0 && (
        <div className="empty-tasks">
          <h2>{t("Your next goal belongs here.", "مكان هدفك القادم هنا.")}</h2>
          <p>
            {t(
              "Ask AOUN for a personalized plan, then add it to My Tasks.",
              "اطلب من عون خطة مخصصة ثم أضفها إلى مهامي.",
            )}
          </p>
          <Link className="primary-button" to="/assistant">
            {t("Talk to AOUN", "تحدث مع عون")}
          </Link>
        </div>
      )}
      <div className={`task-grid detailed-grid ${compact ? "compact-grid" : ""}`}>
        {tasks.map((task) => (
          <TaskCard key={`${task.starter ? "starter" : "saved"}-${task.id}`} task={task} detailed />
        ))}
      </div>
      {taskQuery.hasNextPage && (
        <button
          className="outline-button load-more"
          disabled={taskQuery.isFetchingNextPage}
          onClick={() => void taskQuery.fetchNextPage()}
        >
          {t("Load more tasks", "تحميل المزيد من المهام")}
        </button>
      )}
    </>
  );
}
