import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { applicationClient } from "@/api/applicationClient";
import {
  createClientNote,
  deleteClientNote,
  getClient,
  reviewClientStatus,
  setClientNotePinned,
  setClientStatus,
  updateClient,
} from "@/lib/admin-fns";
import { recordPasswordReset } from "@/lib/activity-fns";
import { getMarketRates } from "@/lib/crypto-fns";
import { useRefreshRates } from "@/hooks/useRefreshRates";
import { useI18n } from "@/lib/i18n";
import { lastSeenLabel } from "@/lib/presence-format";
import { PresenceDot } from "@/components/dash/PresenceDot";
import { ClientRecordTotals } from "@/components/dash/admin/client/ClientRecordTotals";
import { ClientTabs } from "@/components/dash/admin/client/ClientTabs";
import { InfoTab } from "@/components/dash/admin/client/InfoTab";
import { NoteTab } from "@/components/dash/admin/client/NoteTab";
import { AccountTab } from "@/components/dash/admin/client/AccountTab";
import { ContactTab } from "@/components/dash/admin/client/ContactTab";
import { DocumentTab } from "@/components/dash/admin/client/DocumentTab";
import { RequestsTab } from "@/components/dash/admin/client/RequestsTab";
import { splitE164, toE164 } from "@/lib/phone";
import {
  Card,
  ErrorState,
  Loading,
  PageHeader,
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
  const setStatusFn = useServerFn(setClientStatus);
  const reviewStatusFn = useServerFn(reviewClientStatus);
  const logReset = useServerFn(recordPasswordReset);
  const fetchRates = useServerFn(getMarketRates);
  const addNoteFn = useServerFn(createClientNote);
  const pinNoteFn = useServerFn(setClientNotePinned);
  const deleteNoteFn = useServerFn(deleteClientNote);

  const rates = useQuery({
    queryKey: ["market-rates"],
    queryFn: () => fetchRates({ data: {} }),
    staleTime: 60000,
  });
  const { refresh: refreshRates } = useRefreshRates();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["client", clientId],
    queryFn: () => fetchClient({ data: { id: clientId } }),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    phoneCountry: "",
    address: "",
    country: "",
    locale: "en",
    auth_provider: "unknown",
    case_status: "under_research",
  });
  const [tab, setTab] = useState("info");
  const [note, setNote] = useState({ subject: "", body: "", pinned: false });

  useEffect(() => {
    if (!data?.profile) return;
    const phoneParts = splitE164(data.profile.phone);
    setForm({
      full_name: data.profile.full_name || "",
      phone: phoneParts.phone || data.profile.phone || "",
      phoneCountry: phoneParts.country || data.profile.country || "",
      address: data.profile.address || "",
      country: data.profile.country || "",
      locale: data.profile.locale || "en",
      auth_provider: data.profile.auth_provider || "unknown",
      case_status: data.profile.case_status || "under_research",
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
          address: form.address,
          country: form.country,
          locale: form.locale,
          auth_provider: form.auth_provider,
          case_status: form.case_status,
        },
      });
    },
    onSuccess: () => {
      invalidate();
      toast.success(t("dash.savedChanges"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const setStatus = useMutation({
    mutationFn: (payload) => setStatusFn({ data: payload }),
    onSuccess: () => {
      invalidate();
      toast.success(t("dash.statusSaved"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const reviewStatus = useMutation({
    mutationFn: (payload) => reviewStatusFn({ data: payload }),
    onSuccess: (saved, payload) => {
      invalidate();
      toast.success(t(payload.confirmed ? "dash.statusConfirmed" : "dash.statusRejected"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  const addNote = useMutation({
    mutationFn: () =>
      addNoteFn({
        data: {
          client_email: data.profile.user_email,
          subject: note.subject,
          body: note.body,
          pinned: note.pinned,
        },
      }),
    onSuccess: () => {
      setNote({ subject: "", body: "", pinned: false });
      invalidate();
      toast.success(t("dash.noteSaved"));
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  const setPinned = useMutation({
    mutationFn: (payload) => pinNoteFn({ data: payload }),
    onSuccess: invalidate,
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  const removeNote = useMutation({
    mutationFn: (id) => deleteNoteFn({ data: { id } }),
    onSuccess: invalidate,
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  if (isLoading) return <Loading rows={4} />;
  if (isError) return <Card><ErrorState onRetry={() => refetch()} /></Card>;
  if (!data) throw notFound();

  const profile = data.profile;
  const intakeFields = [
    ["intake_language", "intakeLanguage"],
    ["intake_service", "intakeArea"],
    ["intake_amount_lost", "intakeLost"],
    ["intake_best_time", "intakeCallTime"],
    ["intake_message", "intakeMessage"],
  ].filter(([field]) => profile[field]);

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
            <Link to="/client-preview" search={{ clientId: profile.id }} className={btn.ghost}>
              {t("pv.nav")}
            </Link>
            <Link to="/admin/messages" className={btn.ghost}>
              {t("dash.messages")}
            </Link>
            <StatusBadge namespace="acct" value={profile.status || "active"} />
          </div>
        }
      />

      <ClientRecordTotals balances={data.balances} />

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

      <ClientTabs
        value={tab}
        onChange={setTab}
        counts={{ document: data.documents?.length || 0, requests: data.requests?.length || 0 }}
      />

      {tab === "info" && intakeFields.length > 0 && (
        <dl className="grid gap-3 rounded border border-dash-line bg-white p-4 text-sm sm:grid-cols-2">
          {intakeFields.map(([field, label]) => (
            <div key={field} className="min-w-0">
              <dt className="font-medium">{t(`um.${label}`)}</dt>
              <dd className="whitespace-pre-wrap break-words">{profile[field]}</dd>
            </div>
          ))}
        </dl>
      )}

      {tab === "info" && (
        <InfoTab
          t={t}
          profile={profile}
          form={form}
          setForm={setForm}
          lastComment={data.activity?.[0] || null}
          save={save}
          onSetStatus={setStatus}
          onReview={reviewStatus}
          onResetPassword={async () => {
            await applicationClient.auth.resetPasswordRequest(profile.user_email).catch(() => null);
            await logReset({ data: { email: profile.user_email } }).catch(() => null);
            invalidate();
            toast.success(t("dash.resetSent"));
          }}
        />
      )}

      {tab === "note" && (
        <NoteTab
          t={t}
          notes={data.notes || []}
          note={note}
          setNote={setNote}
          addNote={addNote}
          setPinned={setPinned}
          removeNote={removeNote}
        />
      )}

      {tab === "account" && (
        <AccountTab
          clientEmail={profile.user_email}
          clientCountry={profile.country}
          isDemo={!!profile.is_demo}
          canDeleteRecord={data.viewerIsAdmin}
          clientId={profile.id}
          mainAccountStatus={profile.main_account_status}
          cases={data.cases}
          crypto={data.crypto || []}
          balances={data.balances}
          linked={data.linked || []}
          requests={data.accountRequests || []}
          rates={rates.data}
          onRefreshRates={refreshRates}
          onChanged={invalidate}
        />
      )}

      {tab === "contact" && (
        <ContactTab t={t} profile={profile} presence={data.presence} language={language} />
      )}

      {tab === "document" && (
        <DocumentTab
          t={t}
          documents={data.documents || []}
          addresses={data.addresses || []}
          cases={data.cases}
          clientEmail={profile.user_email}
        />
      )}

      {tab === "requests" && <RequestsTab t={t} requests={data.requests || []} canReject={data.viewerIsAdmin} onChanged={invalidate} />}
    </div>
  );
}