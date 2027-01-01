import { createFileRoute } from "@tanstack/react-router";
import { Globe2, LayoutGrid, Info, ShieldCheck, Check } from "lucide-react";
import { useAoun } from "@/components/aoun-context";
import { SignIn } from "@/components/sign-in";
import { Switch } from "@/components/ui/switch";
export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — AOUN AI" },
      {
        name: "description",
        content: "Choose your language and customize your AOUN AI workspace.",
      },
      { property: "og:title", content: "Settings — AOUN AI" },
      { property: "og:description", content: "Make your workspace feel like you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Settings,
});
function Settings() {
  const { t, lang, setLang, compact, setCompact, aiVerified } = useAoun();
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">{t("YOUR WORKSPACE. YOUR WAY.", "مساحتك. بطريقتك.")}</div>
          <h1>{t("Make yourself at home.", "اجعلها مساحتك الخاصة.")}</h1>
          <p>
            {t(
              "A few thoughtful preferences for your everyday experience.",
              "تفضيلات بسيطة لتجربتك اليومية.",
            )}
          </p>
        </div>
      </div>
      <SignIn />
      <section className="settings-card">
        <h2>
          <Globe2 size={21} />
          {t("Language", "اللغة")}
        </h2>
        <p>{t("Choose the language that feels right for you.", "اختر اللغة التي تناسبك.")}</p>
        <div className="language-options">
          {(["en", "ar"] as const).map((l) => (
            <button key={l} onClick={() => setLang(l)} className={lang === l ? "selected" : ""}>
              <span>{l === "en" ? "English" : "العربية"}</span>
              {lang === l && <Check size={18} />}
            </button>
          ))}
        </div>
      </section>
      <section className="settings-card">
        <h2>
          <LayoutGrid size={21} />
          {t("Workspace display", "عرض مساحة العمل")}
        </h2>
        <div className="settings-row">
          <div>
            <label htmlFor="compact-tasks">{t("Compact task cards", "بطاقات مهام مدمجة")}</label>
            <p>
              {t(
                "Show more task cards in a row on larger screens.",
                "اعرض المزيد من بطاقات المهام في الصف على الشاشات الكبيرة.",
              )}
            </p>
          </div>
          <Switch id="compact-tasks" checked={compact} onCheckedChange={setCompact} />
        </div>
      </section>
      <section className="settings-card">
        <h2>
          <ShieldCheck size={21} />
          {t("An honest little note", "ملاحظة واضحة")}
        </h2>
        <p>
          {t(
            "Real OpenAI responses and bilingual personalized plans were tested on the server. Private account saving, restoration and ownership rules passed isolated tests; the full signed-in flow still needs verification. Guest progress is tied to this browser. Account progress restores across devices with internet access. Conversations are session-only. External services and autonomous actions remain unavailable.",
            "تم اختبار استجابات OpenAI الحقيقية والخطط المخصصة باللغتين على الخادم. اجتاز الحفظ الخاص والاستعادة وقواعد الملكية اختبارات معزولة؛ لا تزال تجربة الدخول الكاملة بحاجة إلى التحقق. تقدم الزائر مرتبط بهذا المتصفح. يُستعاد تقدم الحساب عبر الأجهزة مع الإنترنت. المحادثات للجلسة فقط. الخدمات الخارجية والتنفيذ التلقائي غير متاحين.",
          )}
        </p>
        <ul className="feature-list">
          <li>
            {t(
              "Starter tasks · Completion and refresh persistence verified. Account plans · Awaiting signed-in verification.",
              "المهام الأساسية · تم التحقق من الإكمال والحفظ بعد التحديث. خطط الحساب · بانتظار التحقق بعد الدخول.",
            )}
          </li>
          <li>
            {aiVerified
              ? t(
                  "OpenAI · A real response was verified in this session.",
                  "OpenAI · تم التحقق من استجابة حقيقية في هذه الجلسة.",
                )
              : t(
                  "OpenAI · Real English and Arabic responses tested on the server. Sign in to chat.",
                  "OpenAI · تم اختبار استجابات حقيقية بالعربية والإنجليزية على الخادم. سجل الدخول للمحادثة.",
                )}
          </li>
          <li>
            {t(
              "Services · Planning previews only, not bookings or payments.",
              "الخدمات · معاينات تخطيط فقط، وليست حجوزات أو مدفوعات.",
            )}
          </li>
        </ul>
        <div className="settings-meta">
          <Info size={16} />
          {t("AOUN AI · Version 2.0", "عون · النسخة ٢.٠")}
        </div>
      </section>
    </>
  );
}
