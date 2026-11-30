import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { UserRound } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, SubmitButton } from "@/components/auth/parts";
import { CountrySelect } from "@/components/forms/CountrySelect";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { toE164 } from "@/lib/phone";
import { completeMyProfile, getMyProfile } from "@/lib/profile-fns";

export const Route = createFileRoute("/_authed/complete-profile")({
  ssr: false,
  head: () => ({ meta: [{ title: "Complete your profile — IBID-CORP" }] }),
  component: CompleteProfilePage,
});

// The short step after a Google sign-in: country, phone and the terms, then the
// client dashboard. Anyone whose profile already holds both values skips it.
function CompleteProfilePage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const loadProfile = useServerFn(getMyProfile);
  const saveProfile = useServerFn(completeMyProfile);

  const [country, setCountry] = useState("");
  const [phoneCountry, setPhoneCountry] = useState("");
  const [phone, setPhone] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");

  const profile = useQuery({ queryKey: ["my-profile"], queryFn: () => loadProfile({ data: {} }) });

  // A hard redirect, so the portal starts from a clean cache and cannot bounce
  // back here on a stale workspace answer.
  const finish = () => {
    window.location.href = "/dashboard";
  };

  useEffect(() => {
    const record = profile.data;
    if (record?.country && record?.phone) finish();
  }, [profile.data]);

  const mutation = useMutation({
    mutationFn: () =>
      saveProfile({
        data: {
          country,
          phone: toE164(phone, phoneCountry || country),
          full_name: user?.full_name || "",
        },
      }),
    onSuccess: finish,
    onError: () => setError(t("prof.error")),
  });

  function submit(event) {
    event.preventDefault();
    setError("");
    if (!country) return setError(t("cf.countryRequired"));
    if (!phone.trim()) return setError(t("cf.phoneRequired"));
    if (!toE164(phone, phoneCountry || country)) return setError(t("cf.phoneInvalid"));
    if (!accepted) return setError(t("prof.acceptRequired"));
    mutation.mutate();
  }

  return (
    <AuthLayout icon={UserRound} title={t("prof.title")} subtitle={t("prof.subtitle")}>
      <div className="rounded-[3px] border border-border bg-white p-5">
        <p className="text-[12px] leading-relaxed text-navy/60">{t("prof.body")}</p>

        <dl className="mt-4 grid gap-2 border-y border-border py-3 text-[12px]">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[10px] uppercase tracking-[0.12em] text-navy/40">{t("prof.name")}</dt>
            <dd className="truncate font-medium text-navy">{user?.full_name || "—"}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[10px] uppercase tracking-[0.12em] text-navy/40">{t("prof.email")}</dt>
            <dd className="truncate text-navy/70">{user?.email || "—"}</dd>
          </div>
        </dl>

        <form onSubmit={submit} className="mt-4 space-y-3.5">
          <AuthError>{error}</AuthError>

          <div>
            <label htmlFor="profile-country" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
              {t("cf.residence")}
            </label>
            <CountrySelect
              id="profile-country"
              value={country}
              onChange={(code) => {
                setCountry(code);
                setPhoneCountry(code);
              }}
              disabled={mutation.isPending}
            />
          </div>

          <div>
            <label htmlFor="profile-phone" className="mb-1.5 block text-[10.5px] font-medium text-navy/70">
              {t("cf.phone")}
            </label>
            <PhoneInput
              id="profile-phone"
              country={phoneCountry || country}
              phone={phone}
              onCountryChange={setPhoneCountry}
              onPhoneChange={setPhone}
              disabled={mutation.isPending}
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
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

          <SubmitButton busy={mutation.isPending} busyLabel={t("prof.saving")}>
            {t("prof.cta")}
          </SubmitButton>
        </form>
      </div>
    </AuthLayout>
  );
}