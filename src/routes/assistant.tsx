import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Sparkles, Plus, ArrowUp, MessageSquare, Check, ListTodo } from "lucide-react";
import { useAoun } from "@/components/aoun-context";
import { buildPlan } from "@/lib/demo";
export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant — AOUN AI" },
      {
        name: "description",
        content:
          "Explore your goals through an honest demo conversation and structured action plans.",
      },
      { property: "og:title", content: "AI Assistant — AOUN AI" },
      { property: "og:description", content: "Turn a goal into your next actionable step." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Assistant,
});
function Assistant() {
  const {
    t,
    lang,
    draft,
    setDraft,
    conversations,
    setConversations,
    activeChat,
    setActiveChat,
    setTasks,
  } = useAoun();
  const [saved, setSaved] = useState<string[]>([]);
  const bottom = useRef<HTMLDivElement>(null);
  const chat = conversations.find((c) => c.id === activeChat);
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [chat?.messages.length]);
  function send() {
    const text = draft.trim();
    if (!text) return;
    const id = activeChat ?? Date.now();
    const pair = [
      { role: "user" as const, text },
      {
        role: "assistant" as const,
        text: t(
          "Here’s a starting point for your goal. This is a sample plan, not a live AI response. Adapt the steps to fit your situation.",
          "إليك نقطة بداية لهدفك. هذه خطة تجريبية وليست استجابة من ذكاء اصطناعي متصل. عدل الخطوات لتناسب وضعك.",
        ),
        plan: buildPlan(text, lang),
      },
    ];
    setConversations((cs) =>
      cs.some((c) => c.id === id)
        ? cs.map((c) => (c.id === id ? { ...c, messages: [...c.messages, ...pair] } : c))
        : [{ id, title: text, messages: pair }, ...cs],
    );
    setActiveChat(id);
    setDraft("");
  }
  function savePlan(goal: string, steps: string[], key: string) {
    setTasks((ts) => [
      ...ts,
      {
        id: Date.now(),
        title: goal,
        titleAr: goal,
        category: "Personal goal",
        categoryAr: "هدف شخصي",
        steps,
        stepsAr: buildPlan(goal, "ar"),
        done: 0,
        due: "No deadline",
        dueAr: "بدون موعد",
      },
    ]);
    setSaved((s) => [...s, key]);
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">{t("THINK IT THROUGH, TOGETHER", "لنفكر فيها معاً")}</div>
          <h1>{t("A little clarity starts here.", "القليل من الوضوح يبدأ هنا.")}</h1>
          <p>{t("Share a goal. Find your next step.", "شارك هدفاً. اكتشف خطوتك التالية.")}</p>
        </div>
      </div>
      <div className="demo-notice">
        <Sparkles size={17} />
        {t(
          "Demo assistant · Sample responses only. No live AI or autonomous actions are connected.",
          "مساعد تجريبي · استجابات نموذجية فقط. لا يوجد ذكاء اصطناعي متصل أو تنفيذ تلقائي.",
        )}
      </div>
      <div className="chat-layout">
        <aside className="chat-history">
          <button
            className="primary-button"
            onClick={() => {
              setActiveChat(null);
              setDraft("");
            }}
          >
            <Plus size={17} />
            {t("New conversation", "محادثة جديدة")}
          </button>
          <h3>{t("CONVERSATION HISTORY", "سجل المحادثات")}</h3>
          {conversations.length === 0 ? (
            <p>
              {t(
                "Your conversations will appear here during this session.",
                "ستظهر محادثاتك هنا خلال هذه الجلسة.",
              )}
            </p>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                className={`history-item ${c.id === activeChat ? "selected" : ""}`}
                onClick={() => setActiveChat(c.id)}
              >
                <MessageSquare size={16} />
                <span>{c.title}</span>
              </button>
            ))
          )}
        </aside>
        <section className="chat-panel">
          <div className="chat-panel-head">
            <Sparkles size={19} />
            <strong>AOUN AI</strong>
            <span>{t("Demo assistant", "مساعد تجريبي")}</span>
          </div>
          <div className="messages" aria-live="polite">
            {!chat ? (
              <div className="chat-welcome">
                <span className="welcome-spark">
                  <Sparkles size={35} />
                </span>
                <h2>{t("What would you like to make happen?", "ما الذي تريد تحقيقه؟")}</h2>
                <p>
                  {t(
                    "Whether it’s a new habit, a busy week, or a big idea, let’s turn it into a manageable plan.",
                    "سواء كانت عادة جديدة أو أسبوعاً مزدحماً أو فكرة كبيرة، لنحولها إلى خطة سهلة التنفيذ.",
                  )}
                </p>
                <div className="welcome-prompts">
                  {[
                    t("Plan a weekend trip", "خطط لرحلة نهاية الأسبوع"),
                    t("Help me organize my week", "ساعدني في تنظيم أسبوعي"),
                    t("Start a healthier routine", "ابدأ روتيناً صحياً"),
                  ].map((p) => (
                    <button key={p} onClick={() => setDraft(p)}>
                      {p}
                      <ArrowUp size={15} />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              chat.messages.map((m, i) => (
                <div className={`message ${m.role}`} key={`${chat.id}-${i}`}>
                  <span className="message-avatar">
                    {m.role === "assistant" ? <Sparkles size={17} /> : t("You", "أنت")}
                  </span>
                  <div className="message-body">
                    <strong>{m.role === "assistant" ? "AOUN AI" : t("You", "أنت")}</strong>
                    <p>{m.text}</p>
                    {m.plan && (
                      <>
                        <ol className="action-plan">
                          {m.plan.map((step, j) => (
                            <li key={step}>
                              <span>{j + 1}</span>
                              {step}
                            </li>
                          ))}
                        </ol>
                        <button
                          className="outline-button"
                          disabled={saved.includes(`${chat.id}-${i}`)}
                          onClick={() =>
                            savePlan(
                              chat.messages[i - 1]?.text ?? chat.title,
                              m.plan ?? [],
                              `${chat.id}-${i}`,
                            )
                          }
                        >
                          {saved.includes(`${chat.id}-${i}`) ? (
                            <Check size={16} />
                          ) : (
                            <ListTodo size={16} />
                          )}{" "}
                          {saved.includes(`${chat.id}-${i}`)
                            ? t("Added to My Tasks", "أضيفت إلى مهامي")
                            : t("Add plan to My Tasks", "أضف الخطة إلى مهامي")}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={bottom} />
          </div>
          <form
            className="chat-composer"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <textarea
              aria-label={t("Message AOUN", "راسل عون")}
              placeholder={t("Tell AOUN what’s on your mind…", "أخبر عون بما يشغل بالك…")}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <button aria-label={t("Send message", "إرسال الرسالة")} disabled={!draft.trim()}>
              <ArrowUp size={20} />
            </button>
          </form>
          <div className="composer-note">
            {t(
              "Sample plans for inspiration. Review important decisions yourself.",
              "خطط نموذجية للإلهام. راجع القرارات المهمة بنفسك.",
            )}{" "}
            <Link to="/tasks">{t("My Tasks", "مهامي")}</Link>
          </div>
        </section>
      </div>
    </>
  );
}
