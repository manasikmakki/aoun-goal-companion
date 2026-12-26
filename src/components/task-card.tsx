import { useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Plane,
  Heart,
  Wallet,
  Flag,
  LoaderCircle,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useAoun } from "./aoun-context";
import { progress, type Task } from "@/lib/demo";
export function TaskCard({ task, detailed = false }: { task: Task; detailed?: boolean }) {
  const { t, lang, user, updateMutation, browserMutation, progressQuery } = useAoun();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const busy = task.starter
    ? browserMutation.isPending
    : updateMutation.isPending && updateMutation.variables?.data.id === task.id;
  const error = task.starter
    ? browserMutation.isError && browserMutation.variables?.data.taskId === task.id
    : updateMutation.isError && updateMutation.variables?.data.id === task.id;
  const Icon = task.id === 1 ? Plane : task.id === 2 ? Heart : task.id === 3 ? Wallet : Flag;
  const percent = progress(task);
  const progressKnown = task.progressKnown !== false;
  return (
    <article className={`task-card ${progressKnown && percent === 100 ? "task-completed" : ""}`}>
      <div className="task-card-top">
        <span className={`task-icon tone-${task.id % 3}`}>
          <Icon size={19} />
        </span>
        <span className={`task-status ${progressKnown && percent === 100 ? "complete" : ""}`}>
          {!progressKnown ? (
            t("Awaiting sync", "بانتظار المزامنة")
          ) : percent === 100 ? (
            <>
              <Check size={11} />
              {t("Completed", "مكتملة")}
            </>
          ) : percent === 0 ? (
            t("Not started", "لم تبدأ")
          ) : (
            t("In progress", "قيد التنفيذ")
          )}
        </span>
      </div>
      <h3>{lang === "en" ? task.title : task.titleAr}</h3>
      <p>{lang === "en" ? task.category : task.categoryAr}</p>
      <div className="progress-label">
        <span>{t("Progress", "التقدم")}</span>
        <strong>{progressKnown ? `${percent}%` : "—"}</strong>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label={t("Task progress", "تقدم المهمة")}
        aria-valuenow={progressKnown ? percent : undefined}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${progressKnown ? percent : 0}%` }} />
      </div>
      {detailed && (
        <ol className="task-steps">
          {(lang === "en" ? task.steps : task.stepsAr).map((s, i) => (
            <li key={s} className={progressKnown && i < task.done ? "done" : ""}>
              <span>{progressKnown && i < task.done ? <Check size={12} /> : i + 1}</span>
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
            disabled={
              !progressKnown ||
              percent === 100 ||
              busy ||
              (task.starter ? progressQuery.isPending || progressQuery.isError : !user)
            }
            aria-label={
              progressKnown && percent === 100
                ? t("Task completed", "المهمة مكتملة")
                : t("Complete next step", "أكمل الخطوة التالية")
            }
            onClick={() =>
              task.starter
                ? browserMutation.mutate({ data: { taskId: task.id, expectedDone: task.done } })
                : updateMutation.mutate({
                    data: { action: "advance", id: task.id, expectedDone: task.done },
                  })
            }
          >
            {busy ? (
              <LoaderCircle size={15} className="spin" />
            ) : percent === 100 ? (
              <Check size={17} />
            ) : (
              t("Complete next step", "أكمل الخطوة التالية")
            )}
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
      {detailed && user && !task.starter && (
        <button
          className="edit-task-button"
          onClick={() => {
            setTitle(lang === "en" ? task.title : task.titleAr);
            setDue(lang === "en" ? task.due : task.dueAr);
            setEditing(!editing);
          }}
        >
          {editing ? t("Cancel edit", "إلغاء التعديل") : t("Edit task", "تعديل المهمة")}
        </button>
      )}
      {editing && (
        <form
          className="task-edit"
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate(
              { data: { action: "edit", id: task.id, title: title.trim(), due: due.trim(), lang } },
              { onSuccess: () => setEditing(false) },
            );
          }}
        >
          <label>
            {t("Task title", "عنوان المهمة")}
            <input
              required
              maxLength={300}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            {t("Deadline", "الموعد")}
            <input required maxLength={100} value={due} onChange={(e) => setDue(e.target.value)} />
          </label>
          <button className="primary-button" disabled={busy || !title.trim() || !due.trim()}>
            {busy ? t("Saving…", "جارٍ الحفظ…") : t("Save changes", "حفظ التغييرات")}
          </button>
        </form>
      )}
      {error && (
        <p className="error-text" role="alert">
          {t(
            "Could not confirm this update. Your last saved progress is kept; reconnect and try again.",
            "تعذر تأكيد التحديث. تقدمك المحفوظ محفوظ؛ أعد الاتصال وحاول مرة أخرى.",
          )}
        </p>
      )}
    </article>
  );
}
