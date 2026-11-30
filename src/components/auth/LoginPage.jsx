import { Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, GoogleButton, OrDivider, SubmitButton, authInputWithIconClass } from "@/components/auth/parts";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaScreen } from "@/components/auth/MfaParts";
import { loginWithMfa } from "@/lib/authMfa";
import { safeReturnTo } from "@/lib/authReturnTo";
import { oauthErrorKey, translateAuthError } from "@/lib/authMessages";
import { useI18n } from "@/lib/i18n";

const REMEMBERED_EMAIL = "ibid-corp_remembered_email";

// The /login page. ?returnTo= (or the platform's ?from_url=) is where the visitor
// goes after signing in; with none, they land on their dashboard.
export function LoginPage() {
  const returnTo = safeReturnTo();
  const destination = returnTo === "/" ? "/dashboard" : returnTo;
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [errorKey, setErrorKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBERED_EMAIL);
      if (saved) {
        setEmail(saved);
        setRemember(true);
      }
    } catch {
      /* storage unavailable */
    }
    const key = oauthErrorKey();
    if (key) setErrorKey(key);
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setErrorKey("");
    setBusy(true);
    try {
      const result = await loginWithMfa(email, password);
      if (result.mfa_required) {
        setMfaChallenge(result);
        return;
      }
      try {
        if (remember) window.localStorage.setItem(REMEMBERED_EMAIL, email);
        else window.localStorage.removeItem(REMEMBERED_EMAIL);
      } catch {
        /* storage unavailable */
      }
      // A hard redirect: the app re-initializes with the new session.
      window.location.href = destination;
    } catch (err) {
      setError(translateAuthError(err, t));
      setBusy(false);
    }
  }

  // The second sign-in step (authenticator app or text message) replaces the whole page.
  if (mfaChallenge) {
    return (
      <MfaScreen>
        <MfaFlow challenge={mfaChallenge} returnTo={destination} />
      </MfaScreen>
    );
  }

  return (
    <AuthLayout title={t("auth.loginTitle")} subtitle={t("auth.loginSubtitle")}>
      <GoogleButton returnTo={destination} onError={setError} />
      <OrDivider />
      <AuthError>{error || (errorKey ? t(errorKey) : "")}</AuthError>

      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
            {t("auth.email")}
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/25" aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              autoFocus
              placeholder={t("auth.emailPlaceholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={authInputWithIconClass}
              required
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-[10.5px] font-medium text-navy/70">
              {t("auth.password")}
            </label>
            <AuthLink
              to="/forgot-password"
              returnTo={returnTo}
              className="text-[10.5px] text-navy/50 hover:text-brand"
            >
              {t("auth.forgotPassword")}
            </AuthLink>
          </div>
          <PasswordInput
            id="login-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-3.5 w-3.5 cursor-pointer accent-[hsl(var(--brand))]"
          />
          <span className="text-[11px] text-navy/55">{t("auth.rememberMe")}</span>
        </label>

        <SubmitButton busy={busy} busyLabel={t("auth.loggingIn")}>
          {t("auth.login")}
        </SubmitButton>
      </form>

      <p className="mt-5 text-center text-[11.5px] text-navy/50">
        {t("auth.dontHaveAccount")}{" "}
        <AuthLink to="/register" returnTo={returnTo}>
          {t("auth.createOne")}
        </AuthLink>
      </p>
    </AuthLayout>
  );
}