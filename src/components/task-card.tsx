import { ArrowUpRight, CalendarDays, Check, Plane, Heart, Wallet, Flag } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useAoun } from "./aoun-context";
import { progress, advanceTask, type Task } from "@/lib/demo";
export function TaskCard({ task, detailed = false }: { task: Task; detailed?: boolean }) {
  const { t, lang, setTasks } = useAoun();
  const Icon = task.id === 1 ? Plane : task.id === 2 ? Heart : task.id === 3 ? Wallet : Flag;
  const percent = progress(task);
  return (
    <article className="task-card">
      <div className="task-card-top">
        <span className={`task-icon tone-${task.id % 3}`}>
          <Icon size={19} />
        </span>
        <span className={`task-status ${percent === 100 ? "complete" : ""}`}>
          {percent === 100
            ? t("Completed", "مكتملة")
            : percent === 0
              ? t("Not started", "لم تبدأ")
              : t("In progress", "قيد التنفيذ")}
        </span>
      </div>
      <h3>{lang === "en" ? task.title : task.titleAr}</h3>
      <p>{lang === "en" ? task.category : task.categoryAr}</p>
      <div className="progress-label">
        <span>{t("Progress", "التقدم")}</span>
        <strong>{percent}%</strong>
      </div>
      <div className="progress-track">
        <span style={{ width: `${percent}%` }} />
      </div>
      {detailed && (
        <ol className="task-steps">
          {(lang === "en" ? task.steps : task.stepsAr).map((s, i) => (
            <li key={s} className={i < task.done ? "done" : ""}>
              <span>{i < task.done ? <Check size={12} /> : i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      )}
      <div className="task-footer">
        <span>
          <CalendarDays size={14} />
          {lang === "en" ? task.due : task.dueAr}
        </span>
        {detailed ? (
          <button
            disabled={percent === 100}
            onClick={() =>
              setTasks((ts) => ts.map((item) => (item.id === task.id ? advanceTask(item) : item)))
            }
          >
            {percent === 100 ? <Check size={17} /> : t("Complete next step", "أكمل الخطوة التالية")}
          </button>
        ) : (
          <Link
            to="/tasks"
            aria-label={`${t("Open task", "افتح المهمة")}: ${lang === "en" ? task.title : task.titleAr}`}
          >
            <ArrowUpRight size={18} />
          </Link>
        )}
      </div>
    </article>
  );
}
