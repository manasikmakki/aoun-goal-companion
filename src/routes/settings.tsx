import { createFileRoute } from "@tanstack/react-router";
import { Globe2, LayoutGrid, Info, ShieldCheck, Check } from "lucide-react";
import { useAoun } from "@/components/aoun-context";
import { Switch } from "@/components/ui/switch";
export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — AOUN AI" },
      {
        name: "description",
        content: "Choose your language and customize your AOUN AI demo workspace.",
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
  const { t, lang, setLang, compact, setCompact } = useAoun();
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
            "AOUN AI is currently a frontend demonstration. Conversations and tasks last for this browser session and reset on refresh. No account is created, and no live AI, external services, or autonomous agents are connected.",
            "عون هو حالياً عرض تجريبي للواجهة. المحادثات والمهام تستمر لهذه الجلسة وتُعاد عند التحديث. لا يتم إنشاء حساب، ولا توجد خدمات ذكاء اصطناعي أو خدمات خارجية أو وكلاء متصلون.",
          )}
        </p>
        <div className="settings-meta">
          <Info size={16} />
          {t("AOUN AI · Demo version 1.0", "عون · النسخة التجريبية ١.٠")}
        </div>
      </section>
    </>
  );
}
