import { Link } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { applicationClient } from "@/api/applicationClient";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, SubmitButton } from "@/components/auth/parts";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { useI18n } from "@/lib/i18n";

// The /reset-password page; the reset email links here with ?token=.
export function ResetPasswordPage() {
  const { t } = useI18n();
  // Read raw: the router's search parser would turn an all-digit token into a number.
  const token = new URLSearchParams(window.location.search).get("oobCode");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError(t("auth.passwordTooShort"));
      return;
    }
    if (password !== confirm) {
      setError(t("auth.passwordMismatch"));
      return;
    }
    setBusy(true);
    try {
      await applicationClient.auth.resetPassword({ resetToken: token, newPassword: password });
      window.location.href = "/login";
    } catch (err) {
      setError(err.message || t("auth.genericError"));
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout
        icon={AlertTriangle}
        title={t("auth.invalidLinkTitle")}
        subtitle={t("auth.invalidLinkSubtitle")}
        footer={
          <Link to="/forgot-password" className="font-medium text-white/70 hover:text-white">
            {t("auth.requestNewLink")}
          </Link>
        }
      >
        <p className="text-center text-[12.5px] leading-relaxed text-navy/60">
          {t("auth.invalidLinkBody")}
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t("auth.newPasswordTitle")} subtitle={t("auth.newPasswordSubtitle")}>
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label htmlFor="reset-password" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
            {t("auth.newPassword")}
          </label>
          <PasswordInput
            id="reset-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            autoFocus
          />
          <PasswordStrength password={password} />
        </div>
        <div>
          <label htmlFor="reset-confirm" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
            {t("auth.confirmPassword")}
          </label>
          <PasswordInput
            id="reset-confirm"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
          />
        </div>
        <SubmitButton busy={busy} busyLabel={t("auth.resetting")}>
          {t("auth.resetPassword")}
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}