import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { currentIdentity } from "@/lib/firebase-client";
import { useI18n } from "@/lib/i18n";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, SubmitButton } from "@/components/auth/parts";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { translateAuthError } from "@/lib/authMessages";

export const Route = createFileRoute("/_authed/change-password")({ component: ChangePassword });

function ChangePassword() {
  const { t } = useI18n();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (password !== confirm) {
      setError(t("um.passwordMismatch"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const identity = await currentIdentity();
      await reauthenticateWithCredential(identity, EmailAuthProvider.credential(identity.email, current));
      await updatePassword(identity, password);
      await identity.getIdToken(true);
      window.location.assign("/dashboard");
    } catch (failure) {
      setError(translateAuthError(failure, t));
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={t("dash.changePassword")}>
      <AuthError>{error}</AuthError>
      <form className="space-y-3.5" onSubmit={submit}>
        <label className="block text-sm" htmlFor="current-password">{t("um.currentPassword")}</label>
        <PasswordInput id="current-password" value={current} onChange={(event) => setCurrent(event.target.value)} autoComplete="current-password" />
        <label className="block text-sm" htmlFor="new-password">{t("auth.password")}</label>
        <PasswordInput id="new-password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" minLength={12} maxLength={128} />
        <label className="block text-sm" htmlFor="confirm-password">{t("um.confirmPassword")}</label>
        <PasswordInput id="confirm-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" minLength={12} maxLength={128} />
        <SubmitButton busy={busy} disabled={busy}>{t("um.save")}</SubmitButton>
      </form>
    </AuthLayout>
  );
}
