import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getClient, sendClientNotification, updateClient } from "@/lib/admin-fns";
import { recordPasswordReset } from "@/lib/activity-fns";
import { getMarketRates } from "@/lib/crypto-fns";
import { useRefreshRates } from "@/hooks/useRefreshRates";
import { useI18n } from "@/lib/i18n";
import { lastSeenLabel } from "@/lib/presence-format";
import { PresenceDot } from "@/components/dash/PresenceDot";
import { ClientAddressPanel } from "@/components/dash/crypto/ClientAddressPanel";
import { LinkedAccountsPanel } from "@/components/dash/admin/LinkedAccountsPanel";
import { PersonalWalletPanel } from "@/components/dash/crypto/PersonalWalletPanel";
import { ClientAssetsPanel } from "@/components/dash/crypto/ClientAssetsPanel";
import { CountrySelect } from "@/components/forms/CountrySelect";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { splitE164, toE164 } from "@/lib/phone";
import {
  ActivityFeed,
  Card,
  CardHeader,
  ErrorState,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
  StatusBadge,
  btn,
  formatDate,
  formatDateTime,
} from "@/components/dash/primitives";

export const Route = createFileRoute("/_authed/admin/clients/$clientId")({
  head: () => ({ meta: [{ title: "Client — IBID-CORP" }] }),
  component: ClientDetail,
});

function ClientDetail() {
  const { clientId } = Route.useParams();
  const { t, language } = useI18n();
  const queryClient = useQueryClient();
  const fetchClient = useServerFn(getClient);
  const saveClient = useServerFn(updateClient);
  const notify = useServerFn(sendClientNotification);
  const logReset = useServerFn(recordPasswordReset);
  const fetchRates = useServerFn(getMarketRates);

  const rates = useQuery({
    queryKey: ["market-rates"],
    queryFn: () => fetchRates({ data: {} }),
    staleTime: 60000,
  });
  const { refresh: refreshRates } = useRefreshRates();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["client", clientId],
    queryFn: () => fetchClient({ data: { id: clientId } }),
  });

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    phoneCountry: "",
    country: "",
    locale: "en",
    auth_provider: "unknown",
    status: "active",
    role: "client",
    assigned_agent_email: "",
  });
  const [message, setMessage] = useState({ title: "", body: "" });

  useEffect(() => {
    if (!data?.profile) return;
    const phoneParts = splitE164(data.profile.phone);
    setForm({
      full_name: data.profile.full_name || "",
      phone: phoneParts.phone || data.profile.phone || "",
      phoneCountry: phoneParts.country || data.profile.country || "",
      country: data.profile.country || "",
      locale: data.profile.locale || "en",
      auth_provider: data.profile.auth_provider || "unknown",
      status: data.profile.status || "active",
      role: data.profile.role || "client",
      assigned_agent_email: data.profile.assigned_agent_email || "",
    });
  }, [data]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["client", clientId] });
    queryClient.invalidateQueries({ queryKey: ["clients"] });
  };

  const save = useMutation({
    mutationFn: () => {
      const e164 = form.phone.trim() ? toE164(form.phone, form.phoneCountry || form.country) : "";
      if (form.phone.trim() && !e164) {
        throw new Error(t("cf.phoneInvalid"));
      }
      return saveClient({
        data: {
          id: clientId,
          full_name: form.full_name,
          phone: e164,
          country: form.country,
          locale: form.locale,
          auth_provider: form.auth_provider,
          status: form.status,
          role: form.role,
          assigned_agent_email: form.assigned_agent_email,
        },
      });
    },
    onSuccess: () => {
      invalidate();
      toast.success(t("dash.savedChanges"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const send = useMutation({
    mutationFn: () =>
      notify({ data: { email: data.profile.user_email, title: message.title, body: message.body } }),
    onSuccess: () => {
      setMessage({ title: "", body: "" });
      toast.success(t("dash.notificationSent"));
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  if (isLoading) return <Loading rows={4} />;
  if (isError) return <Card><ErrorState onRetry={() => refetch()} /></Card>;
  if (!data) throw notFound();

  const profile = data.profile;

  return (
    <div>
      <Link to="/admin/clients" className="mb-4 inline-flex items-center gap-1.5 text-[11.5px] text-navy/50 hover:text-navy">
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("dash.clients")}
      </Link>

      <PageHeader
        eyebrow={profile.user_email}
        title={profile.full_name || profile.user_email}
        subtitle={`${t("dash.memberSince")} ${formatDate(profile.created_date)}`}
        actions={
          <div className="flex items-center gap-2">
            <Link to="/admin/messages" className={btn.ghost}>
              {t("dash.messages")}
            </Link>
            <StatusBadge namespace="acct" value={profile.status || "active"} />
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[3px] border border-dash-line bg-white px-4 py-2.5 text-[10.5px] text-navy/55">
        <span className="flex items-center gap-2 font-medium text-navy">
          <PresenceDot lastSeen={data.presence?.last_seen} />
          {lastSeenLabel(data.presence?.last_seen, language)}
        </span>
        <span>
          {t("act.lastLogin")}: {data.presence?.last_login ? formatDateTime(data.presence.last_login) : t("act.neverLoggedIn")}
        </span>
        <span>
          {t("act.lastSeen")}: {data.presence?.last_seen ? formatDateTime(data.presence.last_seen) : "—"}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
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
            <Field label={t("act.language")}>
              <Select value={form.locale} onChange={(event) => setForm({ ...form, locale: event.target.value })}>
                <option value="en">EN</option>
                <option value="fr">FR</option>
                <option value="de">DE</option>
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
            <Field label={t("a.accountState")}>
              <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="active">{t("dash.statusActive")}</option>
                <option value="suspended">{t("dash.statusSuspended")}</option>
              </Select>
            </Field>
            <Field label={t("dash.role")}>
              <Select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                <option value="client">{t("role.client")}</option>
                <option value="agent">{t("role.agent")}</option>
                <option value="admin">{t("role.admin")}</option>
              </Select>
            </Field>
            <Field label={t("dash.assignedAgent")}>
              <Select
                value={form.assigned_agent_email}
                onChange={(event) => setForm({ ...form, assigned_agent_email: event.target.value })}
              >
                <option value="">—</option>
                {data.staff.map((member) => (
                  <option key={member.email} value={member.email}>{member.name}</option>
                ))}
              </Select>
            </Field>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button type="submit" disabled={save.isPending} className={btn.primary}>
                {save.isPending ? t("dash.saving") : t("dash.save")}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await base44.auth.resetPasswordRequest(profile.user_email).catch(() => null);
                  await logReset({ data: { email: profile.user_email } }).catch(() => null);
                  invalidate();
                  toast.success(t("dash.resetSent"));
                }}
                className={btn.ghost}
              >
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
          <CardHeader title={t("dash.sendNotification")} />
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!message.title.trim()) return;
              send.mutate();
            }}
            className="space-y-3 p-5"
          >
            <Field label={t("dash.title")} required>
              <Input value={message.title} onChange={(event) => setMessage({ ...message, title: event.target.value })} />
            </Field>
            <Field label={t("dash.description")}>
              <Input value={message.body} onChange={(event) => setMessage({ ...message, body: event.target.value })} />
            </Field>
            <button type="submit" disabled={send.isPending} className={`${btn.primary} w-full`}>
              <Mail className="h-3.5 w-3.5" />
              {t("dash.send")}
            </button>
          </form>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={t("dash.cases")} subtitle={`${data.cases.length}`} />
          {data.cases.length === 0 ? (
            <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.noCases")}</p>
          ) : (
            <ul className="divide-y divide-dash-line">
              {data.cases.map((record) => (
                <li key={record.id}>
                  <Link
                    to="/admin/cases/$caseId"
                    params={{ caseId: record.id }}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-dash-bg/60"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] font-medium text-navy">
                        {record.reference} · {record.title || record.platform}
                      </span>
                      <span className="block text-[10.5px] text-navy/45">
                        {record.agent || "—"} · {formatDate(record.updated_date)}
                      </span>
                    </span>
                    <StatusBadge namespace="case" value={record.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={t("dash.documents")} subtitle={`${data.documents?.length || 0}`} />
          {!data.documents?.length ? (
            <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.noDocuments")}</p>
          ) : (
            <ul className="divide-y divide-dash-line">
              {data.documents.map((document) => (
                <li key={document.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-[11.5px] text-navy">{document.name}</span>
                    <span className="block text-[10px] text-navy/40">
                      {document.category} · {formatDate(document.created_date)}
                    </span>
                  </span>
                  <StatusBadge namespace="doc" value={document.review_status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="lg:col-span-2">
          <ClientAssetsPanel
            clientEmail={profile.user_email}
            cases={data.cases}
            records={data.crypto || []}
            rates={rates.data}
            onRefreshRates={refreshRates}
          />
        </div>

        <div className="lg:col-span-2">
          <ClientAddressPanel
            clientEmail={profile.user_email}
            cases={data.cases}
            addresses={data.addresses || []}
          />
        </div>

        <div className="lg:col-span-2">
          <PersonalWalletPanel clientEmail={profile.user_email} isDemo={!!profile.is_demo} />
        </div>

        <div className="lg:col-span-2">
          <LinkedAccountsPanel rows={data.linked || []} onChanged={invalidate} />
        </div>

        <Card>
          <CardHeader title={t("dash.activity")} subtitle={`${data.documentCount} ${t("dash.documentCount")}`} />
          <ActivityFeed items={data.activity} emptyLabel={t("dash.noActivity")} />
        </Card>
      </div>
    </div>
  );
}