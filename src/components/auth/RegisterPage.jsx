import { Mail, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaScreen } from "@/components/auth/MfaParts";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { CountrySelect } from "@/components/forms/CountrySelect";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { toE164 } from "@/lib/phone";
import { AuthError, AuthLink, GoogleButton, OrDivider, SubmitButton, authInputWithIconClass } from "@/components/auth/parts";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { safeReturnTo } from "@/lib/authReturnTo";
import { oauthErrorKey, translateAuthError } from "@/lib/authMessages";
import { ensureClientProfile } from "@/lib/clientProfile";
import { useI18n } from "@/lib/i18n";

const isAlreadyVerified = (err) => err?.status === 400 && /already verified/i.test(err?.message ?? "");

/**
 * The /register page: register → OTP → verifyOtp → setToken. Registration alone
 * does not sign the user in (the account is unverified), so the code step is never
 * skipped and loginViaEmailPassword is never called right after register.
 */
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
  const [otpCode, setOtpCode] = useState("");
  const [step, setStep] = useState("form");
  const [error, setError] = useState("");
  const [errorKey, setErrorKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);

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
      await base44.auth.register({ email, password });
      setStep("otp");
    } catch (err) {
      setError(translateAuthError(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    setError("");
    setErrorKey("");
    setBusy(true);
    try {
      const result = await base44.auth.verifyOtp({ email, otpCode });
      if (result?.mfa_required) {
        setMfaChallenge(result);
        return;
      }
      if (result?.access_token) base44.auth.setToken(result.access_token);

      // Name and client profile: best effort, never blocking the sign-in itself.
      try {
        await base44.auth.updateMe({ full_name: fullName.trim() });
      } catch {
        /* the account works without the display name */
      }
      try {
        await ensureClientProfile(
          { email, full_name: fullName.trim(), role: "user" },
          { country, phone: toE164(phone, phoneCountry || country) },
        );
      } catch {
        /* created on first dashboard visit instead */
      }

      window.location.href = destination;
    } catch (err) {
      // Verified server-side but the answer never arrived: the code is spent and
      // there is no token, so the only way forward is a normal sign-in.
      if (isAlreadyVerified(err)) setStep("already_verified");
      else setError(translateAuthError(err, t));
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    try {
      await base44.auth.resendOtp(email);
      toast(t("auth.codeSent"), { description: t("auth.codeSentDesc") });
    } catch (err) {
      if (isAlreadyVerified(err)) setStep("already_verified");
      else setError(translateAuthError(err, t));
    }
  }

  // The account is verified; the second sign-in step replaces the whole page and finishes signing in.
  if (mfaChallenge) {
    return (
      <MfaScreen>
        <MfaFlow challenge={mfaChallenge} returnTo={destination} />
      </MfaScreen>
    );
  }

  if (step === "already_verified") {
    return (
      <AuthLayout icon={UserPlus} title={t("auth.registerTitle")} subtitle={t("auth.registerSubtitle")}>
        <p className="mb-4 text-[12.5px] leading-relaxed text-navy/60">
          {t("auth.alreadyVerified", { email })}
        </p>
        <AuthLink
          to="/login"
          returnTo={returnTo}
          className="inline-flex h-11 w-full items-center justify-center rounded-[3px] bg-navy text-[13px] font-medium text-white hover:bg-navy/90"
        >
          {t("auth.signIn")}
        </AuthLink>
      </AuthLayout>
    );
  }

  if (step === "otp") {
    return (
      <AuthLayout icon={UserPlus} title={t("auth.registerTitle")} subtitle={t("auth.registerSubtitle")}>
        <form onSubmit={verify}>
          <p className="mb-4 text-[12.5px] leading-relaxed text-navy/60">
            {t("auth.otpSent", { email })}
          </p>
          <AuthError>{error}</AuthError>
          <div className="mb-6 flex justify-center">
            <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <SubmitButton busy={busy} busyLabel={t("auth.verifying")} disabled={busy || otpCode.length < 6}>
            {t("auth.verify")}
          </SubmitButton>
          <p className="mt-4 text-center text-[11.5px] text-navy/50">
            {t("auth.didntReceive")}{" "}
            <button type="button" onClick={resend} className="font-medium text-brand hover:underline">
              {t("auth.resend")}
            </button>
          </p>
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