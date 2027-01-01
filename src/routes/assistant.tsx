import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import {
  Sparkles,
  Plus,
  ArrowUp,
  MessageSquare,
  Check,
  ListTodo,
  LoaderCircle,
} from "lucide-react";
import { useAoun } from "@/components/aoun-context";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { askAoun } from "@/lib/ai.functions";
import { aiErrorText, type PersonalizedPlan } from "@/lib/ai-schema";
import { SignIn } from "@/components/sign-in";
export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant — AOUN AI" },
      {
        name: "description",
        content: "Explore your goals with OpenAI and personalized bilingual action plans.",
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
    user,
    authReady,
    currentUser,
    tasks,
    saveMutation,
    aiVerified,
    setAiVerified,
    aiBusy,
    setAiBusy,
    aiError,
    setAiError,
  } = useAoun();
  const ask = useServerFn(askAoun);
  const aiMutation = useMutation({ mutationFn: ask, networkMode: "always", retry: false });
  const saved = tasks.flatMap((task) => (task.sourceKey ? [task.sourceKey] : []));
  const bottom = useRef<HTMLDivElement>(null);
  const chat = conversations.find((c) => c.id === activeChat);
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [chat?.messages.length]);
  async function send() {
    const text = draft.trim();
    if (!text || !user || aiBusy || text.length > 16000) return;
    const owner = user.id;
    const id = activeChat ?? Date.now();
    const previous = chat?.messages ?? [];
    const messages =
      previous.at(-1)?.role === "user" && previous.at(-1)?.text === text
        ? previous
        : [...previous, { role: "user" as const, text }];
    setConversations((cs) =>
      cs.some((c) => c.id === id)
        ? cs.map((c) => (c.id === id ? { ...c, messages } : c))
        : [{ id, title: text, messages }, ...cs],
    );
    setActiveChat(id);
    setAiBusy(true);
    setAiError("");
    try {
      const result = await aiMutation.mutateAsync({
        data: { lang, messages: messages.slice(-30).map((m) => ({ role: m.role, text: m.text })) },
      });
      if (currentUser.current !== owner) return;
      if (!result.ok) {
        setAiError(aiErrorText(result.code, lang));
        return;
      }
      setAiVerified(true);
      setConversations((cs) =>
        cs.map((c) =>
          c.id === id
            ? {
                ...c,
                messages: [
                  ...messages,
                  {
                    role: "assistant",
                    text: result.reply,
                    ...(result.plan
                      ? {
                          plan: lang === "en" ? result.plan.steps : result.plan.stepsAr,
                          personalizedPlan: result.plan,
                          sourceKey: result.requestId ?? `${id}-${messages.length}`,
                        }
                      : {}),
                  },
                ],
              }
            : c,
        ),
      );
      setDraft("");
    } catch {
      if (currentUser.current === owner)
        setAiError(
          t(
            "The request could not complete. Your message is preserved; no automatic retry was sent.",
            "تعذر إكمال الطلب. تم الاحتفاظ برسالتك ولم تتم إعادة المحاولة تلقائياً.",
          ),
        );
    } finally {
      setAiBusy(false);
    }
  }
  function savePlan(plan: PersonalizedPlan, sourceKey: string) {
    saveMutation.mutate({ data: { plan, sourceKey } });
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
          aiVerified
            ? "OpenAI response verified in this session · Plans require your review. No autonomous actions."
            : "Real English and Arabic OpenAI responses tested on the server. Sign in to chat. No autonomous actions.",
          aiVerified
            ? "تم التحقق من استجابة OpenAI في هذه الجلسة · راجع الخطط. لا يوجد تنفيذ تلقائي."
            : "تم اختبار استجابات OpenAI الحقيقية بالعربية والإنجليزية على الخادم. سجل الدخول للمحادثة. لا يوجد تنفيذ تلقائي.",
        )}
      </div>
      {authReady && !user && <SignIn />}
      <div className="chat-layout">
        <aside className="chat-history">
          <button
            className="primary-button"
            disabled={aiBusy}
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
                disabled={aiBusy}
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
            <span>{t("OpenAI assistant", "مساعد OpenAI")}</span>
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
                    {m.personalizedPlan && m.sourceKey && (
                      <>
                        <ol className="action-plan">
                          {(lang === "en"
                            ? m.personalizedPlan.steps
                            : m.personalizedPlan.stepsAr
                          ).map((step, j) => (
                            <li key={step}>
                              <span>{j + 1}</span>
                              {step}
                            </li>
                          ))}
                        </ol>
                        <button
                          className="outline-button"
                          disabled={saved.includes(m.sourceKey) || saveMutation.isPending || !user}
                          onClick={() =>
                            m.personalizedPlan &&
                            m.sourceKey &&
                            savePlan(m.personalizedPlan, m.sourceKey)
                          }
                        >
                          {saveMutation.isPending ? (
                            <LoaderCircle className="spin" size={16} />
                          ) : saved.includes(m.sourceKey) ? (
                            <Check size={16} />
                          ) : (
                            <ListTodo size={16} />
                          )}
                          {saved.includes(m.sourceKey)
                            ? t("Added to My Tasks", "أضيفت إلى مهامي")
                            : saveMutation.isPending
                              ? t("Saving…", "جارٍ الحفظ…")
                              : t("Add plan to My Tasks", "أضف الخطة إلى مهامي")}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
            {aiBusy && (
              <div role="status" className="loading-message">
                <LoaderCircle size={18} className="spin" />
                {t(
                  "AOUN is thinking and personalizing your response…",
                  "عون يفكر ويخصص الاستجابة لك…",
                )}
              </div>
            )}
            <div ref={bottom} />
          </div>
          {aiError && (
            <p className="error-text chat-error" role="alert">
              {aiError}
            </p>
          )}
          {saveMutation.isError && (
            <p className="error-text chat-error" role="alert">
              {t("Could not save the plan. Please try again.", "تعذر حفظ الخطة. حاول مرة أخرى.")}
            </p>
          )}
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
              maxLength={16000}
              disabled={aiBusy || !user}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <button
              aria-label={t("Send message", "إرسال الرسالة")}
              disabled={!draft.trim() || aiBusy || !user}
            >
              <ArrowUp size={20} />
            </button>
          </form>
          <div className="composer-note">
            {t(
              "AI can make mistakes. Review important decisions. Conversations last for this session; saved tasks persist.",
              "قد يخطئ الذكاء الاصطناعي. راجع القرارات المهمة. المحادثات لهذه الجلسة؛ المهام المحفوظة تبقى.",
            )}{" "}
            <Link to="/tasks">{t("My Tasks", "مهامي")}</Link>
          </div>
        </section>
      </div>
    </>
  );
}
