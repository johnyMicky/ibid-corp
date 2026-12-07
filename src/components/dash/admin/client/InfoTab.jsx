import { KeyRound } from "lucide-react";
import { CountrySelect } from "@/components/forms/CountrySelect";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { ClientStatusCard } from "@/components/dash/admin/client/ClientStatusCard";
import {
  Card,
  CardHeader,
  Field,
  Input,
  Select,
  btn,
  formatDateTime,
} from "@/components/dash/primitives";

export function InfoTab({ t, profile, form, setForm, lastComment, save, onResetPassword, onSetStatus, onReview }) {
  const latestStatus = (profile.client_status_history || [])[0];
  const statusComment = latestStatus?.comment || "";

  return (
    <div className="space-y-4">
      <ClientStatusCard t={t} profile={profile} onSetStatus={onSetStatus} onReview={onReview} />

      <Card>
        <CardHeader title={t("a.clientProfile")} />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
          className="grid gap-3 p-5 sm:grid-cols-2"
        >
          <Field label={t("dash.name")}>
            <Input value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} />
          </Field>
          <Field label={t("dash.email")} hint={t("dash.passwordHint")}>
            <Input value={profile.user_email} disabled />
          </Field>
          <Field label={t("cf.residence")}>
            <CountrySelect
              compact
              value={form.country}
              onChange={(code) => setForm({ ...form, country: code, phoneCountry: code })}
            />
          </Field>
          <Field label={t("dash.phone")}>
            <PhoneInput
              compact
              country={form.phoneCountry || form.country}
              phone={form.phone}
              onCountryChange={(code) => setForm({ ...form, phoneCountry: code })}
              onPhoneChange={(value) => setForm({ ...form, phone: value })}
            />
          </Field>
          <Field label={t("dash.address")}>
            <Input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
          </Field>
          <Field label={t("act.language")}>
            <Select value={form.locale} onChange={(event) => setForm({ ...form, locale: event.target.value })}>
              <option value="en">EN</option>
              <option value="fr">FR</option>
              <option value="de">DE</option>
            </Select>
          </Field>
          <Field label={t("dash.caseStatus")}>
            <Select
              value={form.case_status}
              onChange={(event) => setForm({ ...form, case_status: event.target.value })}
            >
              <option value="under_research">{t("dash.csUnderResearch")}</option>
              <option value="under_investigation">{t("dash.csUnderInvestigation")}</option>
              <option value="suspended">{t("dash.csSuspended")}</option>
              <option value="frozen">{t("dash.csFrozen")}</option>
              <option value="solved">{t("dash.csSolved")}</option>
            </Select>
          </Field>
          <Field label={t("act.signIn")} hint={t("act.signInHint")}>
            <Select
              value={form.auth_provider}
              onChange={(event) => setForm({ ...form, auth_provider: event.target.value })}
            >
              <option value="unknown">—</option>
              <option value="email">{t("act.providerEmail")}</option>
              <option value="google">Google</option>
              <option value="microsoft">Microsoft</option>
              <option value="apple">Apple</option>
              <option value="sso">SSO</option>
            </Select>
          </Field>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button type="submit" disabled={save.isPending} className={btn.primary}>
              {save.isPending ? t("dash.saving") : t("dash.save")}
            </button>
            <button type="button" onClick={onResetPassword} className={btn.ghost}>
              <KeyRound className="h-3.5 w-3.5" />
              {t("dash.resetPassword")}
            </button>
          </div>
          {["google", "microsoft", "apple", "sso"].includes(form.auth_provider) && (
            <p className="text-[10.5px] leading-relaxed text-navy/45 sm:col-span-2">
              {t("act.oauthPassword")}
            </p>
          )}
        </form>
      </Card>

      <Card>
        <CardHeader title={t("dash.lastComment")} />
        {statusComment ? (
          <div className="px-5 py-4">
            <p className="whitespace-pre-line text-[12px] leading-relaxed text-navy">{statusComment}</p>
            <p className="mt-1.5 text-[10.5px] text-navy/45">
              {t("dash.clientStatus")} · {formatDateTime(latestStatus.at)}
              {latestStatus.by ? ` · ${latestStatus.by}` : ""}
            </p>
          </div>
        ) : lastComment ? (
          <div className="px-5 py-4">
            <p className="text-[12px] leading-relaxed text-navy">{lastComment.detail || lastComment.action}</p>
            <p className="mt-1.5 text-[10.5px] text-navy/45">
              {lastComment.actor_email} · {formatDateTime(lastComment.created_date)}
            </p>
          </div>
        ) : (
          <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.noComment")}</p>
        )}
      </Card>
    </div>
  );
}