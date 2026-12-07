import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from "firebase/auth";
import { clientAuth } from "@/lib/firebase-client";
import { completeMyProfile } from "@/lib/profile-fns";
import { Mail, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { CountrySelect } from "@/components/forms/CountrySelect";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { toE164 } from "@/lib/phone";
import { AuthError, AuthLink, GoogleButton, OrDivider, SubmitButton, authInputWithIconClass } from "@/components/auth/parts";
import { safeReturnTo } from "@/lib/authReturnTo";
import { oauthErrorKey, translateAuthError } from "@/lib/authMessages";
import { useI18n } from "@/lib/i18n";


export function RegisterPage() {
  const returnTo = safeReturnTo();
  const destination = returnTo === "/" ? "/dashboard" : returnTo;
  const { t } = useI18n();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [phoneCountry, setPhoneCountry] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [step, setStep] = useState("form");
  const [error, setError] = useState("");
  const [errorKey, setErrorKey] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const key = oauthErrorKey();
    if (key) setErrorKey(key);
  }, []);

  async function register(e) {
    e.preventDefault();
    setError("");
    setErrorKey("");

    if (!fullName.trim()) {
      setError(t("auth.nameRequired"));
      return;
    }
    if (!country) {
      setError(t("cf.countryRequired"));
      return;
    }
    if (!phone.trim()) {
      setError(t("cf.phoneRequired"));
      return;
    }
    if (!toE164(phone, phoneCountry || country)) {
      setError(t("cf.phoneInvalid"));
      return;
    }
    if (!accepted) {
      setError(t("auth.acceptTermsRequired"));
      return;
    }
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
      const { user } = await createUserWithEmailAndPassword(clientAuth(), email, password);
      setStep("verification");
      await updateProfile(user, { displayName: fullName.trim() });
      await sendEmailVerification(user);
    } catch (err) {
      setError(translateAuthError(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function verify(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = clientAuth().currentUser;
      await user.reload();
      if (!user.emailVerified) {
        setError(t("um.verificationPending"));
        return;
      }
      await user.getIdToken(true);
      await completeMyProfile({ data: { country, phone: toE164(phone, phoneCountry || country), full_name: fullName.trim() } });
      window.location.assign(destination);
    } catch (error) {
      setError(translateAuthError(error, t));
    } finally {
      setBusy(false);
    }
  }

  if (step === "verification") {
    return (
      <AuthLayout icon={UserPlus} title={t("auth.registerTitle")} subtitle={t("auth.registerSubtitle")}>
        <form onSubmit={verify} className="space-y-3">
          <p className="text-[12.5px] text-navy/60">{t("um.verificationLink")} {email}</p>
          <AuthError>{error}</AuthError>
          <SubmitButton busy={busy} busyLabel={t("auth.verifying")}>{t("auth.verify")}</SubmitButton>
          <button type="button" className="text-brand hover:underline" onClick={async () => {
            try {
              await sendEmailVerification(clientAuth().currentUser);
              toast.success(t("um.verificationLink"));
            } catch (error) {
              setError(translateAuthError(error, t));
            }
          }}>{t("auth.resend")}</button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={UserPlus} title={t("auth.registerTitle")} subtitle={t("auth.registerSubtitle")}>
      <GoogleButton
        returnTo={destination}
        onError={setError}
        disabled={!accepted}
        disabledHint={t("auth.googleTermsRequired")}
      />
      <OrDivider />
      <AuthError>{error || (errorKey ? t(errorKey) : "")}</AuthError>

      <form onSubmit={register} className="space-y-3.5">
        <div>
          <label htmlFor="register-name" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
            {t("auth.fullName")}
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            autoFocus
            placeholder={t("auth.fullNamePlaceholder")}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-11 w-full rounded-[3px] border border-input bg-white px-3 text-[13px] text-navy transition-colors placeholder:text-navy/25 focus:border-slate-900/45 focus:outline-none focus:ring-2 focus:ring-slate-900/5 disabled:opacity-60"
            disabled={busy}
            required
          />
        </div>

        <div>
          <label htmlFor="register-email" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
            {t("auth.email")}
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/25" aria-hidden="true" />
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder={t("auth.emailPlaceholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={authInputWithIconClass}
              disabled={busy}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="register-country" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
            {t("cf.residence")}
          </label>
          <CountrySelect
            id="register-country"
            value={country}
            onChange={(code) => {
              setCountry(code);
              setPhoneCountry(code);
            }}
            disabled={busy}
          />
        </div>

        <div>
          <label htmlFor="register-phone" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
            {t("cf.phone")}
          </label>
          <PhoneInput
            id="register-phone"
            country={phoneCountry || country}
            phone={phone}
            onCountryChange={setPhoneCountry}
            onPhoneChange={setPhone}
            disabled={busy}
          />
        </div>

        <div>
          <label htmlFor="register-password" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
            {t("auth.password")}
          </label>
          <PasswordInput
            id="register-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            disabled={busy}
          />
          <PasswordStrength password={password} />
        </div>

        <div>
          <label htmlFor="register-confirm" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
            {t("auth.confirmPassword")}
          </label>
          <PasswordInput
            id="register-confirm"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            disabled={busy}
          />
        </div>

        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-[2px] h-3.5 w-3.5 shrink-0 cursor-pointer accent-[hsl(var(--brand))]"
          />
          <span className="text-[10.5px] leading-[1.7] text-navy/55">
            {t("auth.acceptTermsPrefix")}{" "}
            <Link to="/terms" target="_blank" className="font-medium text-brand hover:underline">
              {t("auth.termsOfService")}
            </Link>{" "}
            &{" "}
            <Link to="/privacy" target="_blank" className="font-medium text-brand hover:underline">
              {t("auth.privacyPolicy")}
            </Link>
          </span>
        </label>

        <SubmitButton busy={busy} busyLabel={t("auth.creatingAccount")}>
          {t("auth.createAccount")}
        </SubmitButton>
      </form>

      <p className="mt-5 text-center text-[11.5px] text-navy/50">
        {t("auth.alreadyHaveAccount")}{" "}
        <AuthLink to="/login" returnTo={returnTo}>
          {t("auth.logIn")}
        </AuthLink>
      </p>
    </AuthLayout>
  );
}