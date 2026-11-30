import { ArrowLeft, Mail } from "lucide-react";
import { useState } from "react";
import { applicationClient } from "@/api/applicationClient";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthLink, SubmitButton, authInputWithIconClass } from "@/components/auth/parts";
import { safeReturnTo } from "@/lib/authReturnTo";
import { useI18n } from "@/lib/i18n";

// The /forgot-password page. Always ends in the generic "if an account exists"
// message: the API does not reveal whether the email is registered, and neither should the UI.
export function ForgotPasswordPage() {
  const returnTo = safeReturnTo();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await applicationClient.auth.resetPasswordRequest(email);
    } catch {
      // Same outcome either way.
    } finally {
      setBusy(false);
      setSent(true);
    }
  }

  return (
    <AuthLayout icon={Mail} title={t("auth.resetTitle")} subtitle={t("auth.resetSubtitle")}>
      {sent ? (
        <p className="text-center text-[12.5px] leading-relaxed text-navy/60">
          {t("auth.resetSent")}
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-3.5">
          <div>
            <label htmlFor="forgot-email" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
              {t("auth.email")}
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/25" aria-hidden="true" />
              <input
                id="forgot-email"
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
          <SubmitButton busy={busy} busyLabel={t("auth.sending")}>
            {t("auth.sendResetLink")}
          </SubmitButton>
        </form>
      )}
      <p className="mt-5 text-center text-[11.5px] text-navy/50">
        <AuthLink to="/login" returnTo={returnTo} className="font-medium text-brand hover:underline">
          <ArrowLeft className="mr-1 inline h-3 w-3" aria-hidden="true" />
          {t("auth.backToLogin")}
        </AuthLink>
      </p>
    </AuthLayout>
  );
}