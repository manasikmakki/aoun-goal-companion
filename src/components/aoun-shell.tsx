import { Link, useRouterState } from "@tanstack/react-router";
import {
  House,
  Sparkles,
  ListTodo,
  LayoutGrid,
  Settings,
  ArrowUpRight,
  Globe2,
  ChevronDown,
  PanelLeftClose,
} from "lucide-react";
import type { ReactNode } from "react";
import { useAoun } from "./aoun-context";
export function Brand({ small = false }: { small?: boolean }) {
  return (
    <span className={`brand ${small ? "small" : ""}`}>
      <span className="brand-symbol">
        A<span />
      </span>
      <span>
        AOUN<span className="brand-ai"> AI</span>
      </span>
    </span>
  );
}
const nav = [
  { to: "/", en: "Home", ar: "الرئيسية", icon: House },
  { to: "/assistant", en: "AI Assistant", ar: "مساعد الذكاء", icon: Sparkles },
  { to: "/tasks", en: "My Tasks", ar: "مهامي", icon: ListTodo },
  { to: "/services", en: "Services", ar: "الخدمات", icon: LayoutGrid },
  { to: "/settings", en: "Settings", ar: "الإعدادات", icon: Settings },
] as const;
export function AounShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang, user, aiVerified } = useAoun();
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="app-shell" dir={lang === "ar" ? "rtl" : "ltr"}>
      <aside className="sidebar">
        <Link to="/" aria-label="AOUN AI home">
          <Brand />
        </Link>
        <div className="workspace-label">
          {t("YOUR WORKSPACE", "مساحتك الخاصة")}
          <PanelLeftClose size={14} />
        </div>
        <nav aria-label={t("Main navigation", "القائمة الرئيسية")}>
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className={`nav-link ${path === n.to ? "active" : ""}`}>
              <n.icon size={20} />
              <span>{t(n.en, n.ar)}</span>
              {n.to === "/assistant" && <span className="nav-new">{t("NEW", "جديد")}</span>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="companion-card">
            <span className="mini-spark">
              <Sparkles size={19} />
            </span>
            <h3>{t("A little help. A lot of possibility.", "مساعدة صغيرة. إمكانيات كبيرة.")}</h3>
            <p>
              {t(
                "Turn your next big idea into a clear, achievable plan.",
                "حول فكرتك القادمة إلى خطة واضحة وقابلة للتحقيق.",
              )}
            </p>
            <Link to="/assistant">
              {t("Let’s make it happen", "لنحققها معاً")}
              <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="profile">
            <span className="avatar">Y</span>
            <div>
              <strong>{t("Your workspace", "مساحتك الخاصة")}</strong>
              <small>
                {user ? t("Private account", "حساب خاص") : t("Guest workspace", "مساحة الزائر")}
              </small>
            </div>
            <ChevronDown size={15} />
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <span className="breadcrumb">
            {t("Workspace", "مساحتي")}
            <span>/</span>
            <strong>
              {t(
                nav.find((n) => n.to === path)?.en ?? "Home",
                nav.find((n) => n.to === path)?.ar ?? "الرئيسية",
              )}
            </strong>
          </span>
          <Link to="/" className="mobile-brand">
            <Brand small />
          </Link>
          <div className="topbar-actions">
            <span className="demo-pill">
              <span />
              {user ? t("Private workspace", "مساحة خاصة") : t("Guest workspace", "مساحة الزائر")}
            </span>
            <button
              className="language-button"
              onClick={() => setLang(lang === "en" ? "ar" : "en")}
              aria-label={t("Switch to Arabic", "Switch to English")}
            >
              <Globe2 size={17} />
              <span>{lang === "en" ? "العربية" : "English"}</span>
            </button>
            <Link to="/settings" className="topbar-account">
              {user ? t("Account", "الحساب") : t("Sign in", "تسجيل الدخول")}
            </Link>
          </div>
        </header>
        <main className="main-content">{children}</main>
        <footer className="app-footer">
          <span>© 2026 AOUN AI</span>
          <span>{t("Thoughtfully designed. Built around you.", "صُمم بعناية. من أجلك.")}</span>
          <span>
            <span className="status-dot" />
            {aiVerified
              ? t(
                  "OpenAI verified · No autonomous actions",
                  "OpenAI تم التحقق · لا يوجد تنفيذ تلقائي",
                )
              : t(
                  "Task progress active · AI awaiting verification",
                  "تقدم المهام يعمل · الذكاء الاصطناعي بانتظار التحقق",
                )}
          </span>
        </footer>
      </div>
      <nav className="mobile-nav" aria-label={t("Mobile navigation", "التنقل على الهاتف")}>
        {nav.map((n) => (
          <Link key={n.to} to={n.to} className={path === n.to ? "active" : ""}>
            <n.icon size={21} />
            <span>{t(n.en, n.ar)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
