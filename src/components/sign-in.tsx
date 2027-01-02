import { useState } from "react";
import { Mail, LogOut, LoaderCircle } from "lucide-react";
import { useAoun } from "./aoun-context";
import { getBrowserAuth } from "@/lib/browser-auth";
export function SignIn() {
  const { t, user, authReady, authAvailable, signOut } = useAoun();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  async function submit() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const auth = getBrowserAuth();
      if (!auth) throw new Error("Account sign-in is unavailable in this preview.");
      const { error } = await auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin + "/settings" },
      });
      if (error) throw error;
      setNotice(
        t(
          "Check your email for a secure sign-in link. Your account opens after you follow it.",
          "تحقق من بريدك الإلكتروني لرابط الدخول الآمن. يفتح حسابك بعد اتباع الرابط.",
        ),
      );
    } catch {
      setError(
        t(
          "Could not send the sign-in link. Check your email and try again later.",
          "تعذر إرسال رابط الدخول. تحقق من البريد وحاول لاحقاً.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="settings-card">
      <h2>
        <Mail size={21} />
        {t("Your private account", "حسابك الخاص")}
      </h2>
      {!authReady ? (
        <p role="status">{t("Checking your session…", "جارٍ التحقق من الجلسة…")}</p>
      ) : !authAvailable ? (
        <p role="alert">
          {t(
            "Account sign-in is unavailable in this preview. Guest tasks and progress remain available.",
            "تسجيل الدخول غير متاح في هذه المعاينة. تبقى مهام الضيف وتقدمه متاحين.",
          )}
        </p>
      ) : user ? (
        <>
          <p>
            {t("Signed in as", "تم تسجيل الدخول باسم")} {user.email}
          </p>
          <button
            className="outline-button account-action"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await signOut();
              } catch {
                setError(
                  t("Could not sign out. Please try again.", "تعذر تسجيل الخروج. حاول مرة أخرى."),
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <LogOut size={16} />
            {t("Sign out", "تسجيل الخروج")}
          </button>
        </>
      ) : (
        <>
          <p>
            {t(
              "Sign in with an email link to use real AI and keep your saved tasks private. No password is needed.",
              "سجل الدخول برابط البريد لاستخدام الذكاء الاصطناعي وحفظ مهامك الخاصة. لا تحتاج إلى كلمة مرور.",
            )}
          </p>
          <form
            className="sign-in-form"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <label htmlFor="sign-in-email">{t("Email address", "البريد الإلكتروني")}</label>
            <input
              id="sign-in-email"
              type="email"
              autoComplete="email"
              maxLength={255}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <button className="primary-button" disabled={busy}>
              {busy ? <LoaderCircle className="spin" size={16} /> : <Mail size={16} />}{" "}
              {busy
                ? t("Sending link…", "جارٍ إرسال الرابط…")
                : t("Send sign-in link", "إرسال رابط الدخول")}
            </button>
          </form>
        </>
      )}
      {notice && <p role="status">{notice}</p>}
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
