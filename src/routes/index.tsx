import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  ListTodo,
  CircleCheck,
  MessagesSquare,
  Plane,
  BriefcaseBusiness,
  Heart,
  CalendarDays,
  Send,
  Lightbulb,
  ChevronRight,
} from "lucide-react";
import { useAoun } from "@/components/aoun-context";
import { TaskCard } from "@/components/task-card";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AOUN AI — Your Intelligent Partner" },
      {
        name: "description",
        content:
          "A thoughtful bilingual workspace for everyday goals, intelligent planning and task progress.",
      },
      { property: "og:title", content: "AOUN AI — Your Intelligent Partner" },
      {
        property: "og:description",
        content: "Make room for what matters. Plan your goals with AOUN AI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});
function Home() {
  const { t, tasks, draft, setDraft, conversations, user, taskQuery } = useAoun();
  const navigate = useNavigate();
  const start = (text?: string) => {
    if (text) setDraft(text);
    void navigate({ to: "/assistant" });
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {t("A LITTLE CLARITY FOR YOUR EVERYDAY", "وضوح أكبر لحياتك اليومية")}
          </div>
          <h1>
            {t("Good things start with a little help.", "الأشياء الجميلة تبدأ بقليل من المساعدة.")}
            <span className="greeting-star">✧</span>
          </h1>
          <p>
            {t(
              "A clearer mind. A simpler day. Let’s move your ideas forward.",
              "ذهن أكثر صفاء. يوم أبسط. لندفع أفكارك إلى الأمام.",
            )}
          </p>
        </div>
        <span className="date-label">
          <CalendarDays size={15} />
          {t("Wednesday, December 23", "الأربعاء، ٢٣ ديسمبر")}
        </span>
      </div>
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-tag">
            <Sparkles size={14} />
            {t("INTELLIGENCE, WITH YOU IN MIND", "ذكاء يفهم احتياجاتك")}
          </div>
          <h2>
            {t("Your Intelligent Partner", "شريكك الذكي")}
            <br />
            <span>{t("in Everyday Life.", "في الحياة اليومية.")}</span>
          </h2>
          <p>
            {t(
              "From the first “what if” to the final “done.” AOUN helps you find clarity, make a plan, and take the next step.",
              "من أول فكرة إلى آخر إنجاز. عون يساعدك على الوضوح، ووضع خطة، واتخاذ الخطوة التالية.",
            )}
          </p>
          <button className="gold-button" onClick={() => start()}>
            <Sparkles size={17} />
            {t("Let’s talk to AOUN", "تحدث مع عون")}
            <ArrowRight size={17} />
          </button>
          <div className="hero-foot">
            <span className="hero-foot-dot" />
            {t(
              "Your goals. Your pace. A little guidance along the way.",
              "أهدافك. وتيرتك. وقليل من الإرشاد في الطريق.",
            )}
          </div>
        </div>
        <div className="orb-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="orb">
            <div className="orb-core">✦</div>
          </div>
          <span className="orb-star star-one">✧</span>
          <span className="orb-star star-two">✦</span>
          <span className="orb-caption">
            A LITTLE INTELLIGENCE.
            <br />
            INFINITE POSSIBILITY.
          </span>
        </div>
      </section>
      <section className="stats-grid" aria-label={t("Workspace overview", "نظرة عامة")}>
        <Stat
          icon={ListTodo}
          label={t("Active tasks shown", "المهام النشطة المعروضة")}
          value={String(tasks.filter((x) => x.done < x.steps.length).length).padStart(2, "0")}
          foot={t("A step closer to your goals", "خطوة أقرب إلى أهدافك")}
          tone="green"
        />
        <Stat
          icon={CircleCheck}
          label={t("Steps completed shown", "الخطوات المكتملة المعروضة")}
          value={String(tasks.reduce((n, x) => n + x.done, 0)).padStart(2, "0")}
          foot={t("Small wins, meaningful progress", "إنجازات صغيرة، تقدم حقيقي")}
          tone="gold"
        />
        <Stat
          icon={MessagesSquare}
          label={t("Conversations", "المحادثات")}
          value={String(conversations.length).padStart(2, "0")}
          foot={t("Every idea starts a conversation", "كل فكرة تبدأ بمحادثة")}
          tone="purple"
        />
      </section>
      <section className="ask-card">
        <div className="section-title">
          <h2>
            <Sparkles size={19} />
            {t("What’s on your mind?", "ما الذي يشغل بالك؟")}
          </h2>
          <span className="subtle-label">
            {t(
              "BIG GOALS. SMALL QUESTIONS. ALL WELCOME.",
              "أهداف كبيرة أو أسئلة صغيرة. أهلاً بكل فكرة.",
            )}
          </span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) start();
          }}
          className="quick-input"
        >
          <input
            aria-label={t("Describe your goal", "صف هدفك")}
            placeholder={t(
              "Ask anything, or tell me what you’d like to accomplish…",
              "اسأل أي شيء، أو أخبرني بما تريد تحقيقه…",
            )}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button aria-label={t("Send your goal", "أرسل هدفك")} disabled={!draft.trim()}>
            <ArrowRight size={19} />
          </button>
        </form>
        <div className="prompt-chips">
          {[
            { icon: Plane, en: "Plan a trip", ar: "خطط لرحلة" },
            { icon: BriefcaseBusiness, en: "Organize my day", ar: "نظم يومي" },
            { icon: Heart, en: "Build a healthy habit", ar: "ابدأ عادة صحية" },
            { icon: Lightbulb, en: "Explore an idea", ar: "استكشف فكرة" },
          ].map((p) => (
            <button key={p.en} onClick={() => start(t(p.en, p.ar))}>
              <p.icon size={14} />
              {t(p.en, p.ar)}
              <ArrowUpRight size={13} />
            </button>
          ))}
        </div>
      </section>
      <section className="tasks-section">
        <div className="section-title">
          <div>
            <h2>{t("Your plans in motion", "خططك تتحقق")}</h2>
            <p>
              {t(
                "One step at a time. You’re making it happen.",
                "خطوة تلو الأخرى. أنت تحقق أهدافك.",
              )}
            </p>
          </div>
          <Link to="/tasks" className="text-link">
            {t("View all tasks", "عرض جميع المهام")}
            <ArrowRight size={16} />
          </Link>
        </div>
        {user && taskQuery.isPending && (
          <p role="status">{t("Loading your saved tasks…", "جارٍ تحميل مهامك المحفوظة…")}</p>
        )}
        {user && taskQuery.isError && (
          <p role="alert" className="error-text">
            {t(
              "Could not load your tasks. Open My Tasks to try again.",
              "تعذر تحميل المهام. افتح مهامي للمحاولة مرة أخرى.",
            )}
          </p>
        )}
        {user && !taskQuery.isPending && !taskQuery.isError && tasks.length === 0 && (
          <div className="empty-tasks">
            <p>
              {t(
                "No saved plans yet. Start a conversation and add your first personalized plan.",
                "لا توجد خطط محفوظة بعد. ابدأ محادثة وأضف أول خطة مخصصة.",
              )}
            </p>
            <Link to="/assistant" className="text-link">
              {t("Create your first plan", "أنشئ خطتك الأولى")}
            </Link>
          </div>
        )}
        {!user && (
          <p className="composer-note">
            {t(
              "Starter plans · Open My Tasks to complete steps and save progress.",
              "خطط أساسية · افتح مهامي لإكمال الخطوات وحفظ التقدم.",
            )}
          </p>
        )}
        <div className="task-grid">
          {tasks.map((task) => (
            <TaskCard key={`${task.starter ? "starter" : "saved"}-${task.id}`} task={task} />
          ))}
        </div>
      </section>
      <section className="bottom-grid">
        <div className="discover-card">
          <span className="discover-icon">
            <LayoutIcon />
          </span>
          <div>
            <h3>
              {t("A world of possibilities, in one place.", "عالم من الإمكانيات، في مكان واحد.")}
            </h3>
            <p>
              {t(
                "Discover everyday services to make life a little easier.",
                "اكتشف خدمات يومية تجعل حياتك أسهل.",
              )}
            </p>
            <Link to="/services" className="text-link">
              {t("Explore services", "استكشف الخدمات")}
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
        <div className="note-card">
          <Lightbulb size={23} />
          <div>
            <span className="eyebrow">{t("A GENTLE REMINDER", "تذكير لطيف")}</span>
            <p>
              {t(
                "You don’t need to have it all figured out. Just start with the next small step.",
                "لا تحتاج إلى معرفة كل شيء. ابدأ فقط بالخطوة الصغيرة التالية.",
              )}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
function LayoutIcon() {
  return <Send size={23} />;
}
function Stat({
  icon: Icon,
  label,
  value,
  foot,
  tone,
}: {
  icon: typeof ListTodo;
  label: string;
  value: string;
  foot: string;
  tone: string;
}) {
  return (
    <article className="stat-card">
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <p>{foot}</p>
      </div>
      <span className={`stat-icon ${tone}`}>
        <Icon size={21} />
      </span>
    </article>
  );
}
