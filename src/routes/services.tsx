import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Plane,
  Heart,
  Wallet,
  BriefcaseBusiness,
  GraduationCap,
  House,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { useAoun } from "@/components/aoun-context";
export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Services — AOUN AI" },
      {
        name: "description",
        content:
          "Explore everyday planning categories. Digital service integrations are not yet connected.",
      },
      { property: "og:title", content: "Services — AOUN AI" },
      {
        property: "og:description",
        content: "Explore everyday possibilities with a little guidance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Services,
});
function Services() {
  const { t, setDraft } = useAoun();
  const services = [
    {
      icon: Plane,
      en: "Travel & lifestyle",
      ar: "السفر ونمط الحياة",
      desc: "Make your next adventure a little easier.",
      descAr: "اجعل مغامرتك القادمة أسهل.",
      goal: "Plan my next trip",
      goalAr: "خطط لرحلتي القادمة",
    },
    {
      icon: Heart,
      en: "Health & wellbeing",
      ar: "الصحة والعافية",
      desc: "Make space for healthier everyday habits.",
      descAr: "خصص وقتاً لعادات يومية أكثر صحة.",
      goal: "Create a healthy daily routine",
      goalAr: "ضع روتيناً يومياً صحياً",
    },
    {
      icon: Wallet,
      en: "Personal finance",
      ar: "المالية الشخصية",
      desc: "Bring a little clarity to your monthly budget.",
      descAr: "أضف الوضوح إلى ميزانيتك الشهرية.",
      goal: "Organize my monthly budget",
      goalAr: "نظم ميزانيتي الشهرية",
    },
    {
      icon: BriefcaseBusiness,
      en: "Work & productivity",
      ar: "العمل والإنتاجية",
      desc: "Organize the busy days and focus on what matters.",
      descAr: "نظم أيامك المزدحمة وركز على المهم.",
      goal: "Organize my work week",
      goalAr: "نظم أسبوع عملي",
    },
    {
      icon: GraduationCap,
      en: "Learning & growth",
      ar: "التعلم والتطوير",
      desc: "Turn curiosity into your next new skill.",
      descAr: "حول فضولك إلى مهارة جديدة.",
      goal: "Create a plan to learn a new skill",
      goalAr: "ضع خطة لتعلم مهارة جديدة",
    },
    {
      icon: House,
      en: "Everyday essentials",
      ar: "احتياجات الحياة اليومية",
      desc: "Less life admin. More time for you.",
      descAr: "وقت أقل للتفاصيل. وقت أكثر لك.",
      goal: "Organize my everyday errands",
      goalAr: "نظم مهامي اليومية",
    },
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {t("MORE POSSIBILITIES. LESS COMPLEXITY.", "إمكانيات أكثر. تعقيد أقل.")}
          </div>
          <h1>{t("A little help for every part of life.", "مساعدة لكل جانب من حياتك.")}</h1>
          <p>
            {t("Explore a category and start with a simple plan.", "استكشف فئة وابدأ بخطة بسيطة.")}
          </p>
        </div>
      </div>
      <div className="demo-notice">
        <ShieldCheck size={18} />
        {t(
          "Service previews only. No bookings, payments, or external actions are available.",
          "معاينات خدمات فقط. لا تتوفر حجوزات أو مدفوعات أو إجراءات خارجية.",
        )}
      </div>
      <div className="service-grid">
        {services.map((s) => (
          <article className="service-card" key={s.en}>
            <div className="section-title">
              <span className="service-icon">
                <s.icon size={25} />
              </span>
              <span className="task-status">{t("Preview", "معاينة")}</span>
            </div>
            <h2>{t(s.en, s.ar)}</h2>
            <p>{t(s.desc, s.descAr)}</p>
            <Link
              to="/assistant"
              onClick={() => setDraft(t(s.goal, s.goalAr))}
              className="text-link"
            >
              {t("Explore with AOUN", "استكشف مع عون")}
              <ArrowUpRight size={16} />
            </Link>
          </article>
        ))}
      </div>
    </>
  );
}
