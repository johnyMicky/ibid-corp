import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronRight, UserPlus } from "lucide-react";
import { inviteUser, listClients } from "@/lib/admin-fns";
import { countryName, flagEmoji, isStoredCountryCode } from "@/lib/countries";
import { AREAS, CALL_TIMES, LANGUAGE_OPTIONS } from "@/lib/claim-options";
import { CountrySelect } from "@/components/forms/CountrySelect";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { toE164 } from "@/lib/phone";
import { useI18n } from "@/lib/i18n";
import {
  DemoBadge,
  Field,
  Input,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
  btn,
  formatDate,
} from "@/components/dash/primitives";
import { FilterSelect, Pagination, TableShell, Toolbar } from "@/components/dash/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authed/admin/clients/")({
  head: () => ({ meta: [{ title: "Clients — IBID-CORP" }] }),
  component: ClientsPage,
});

const EMPTY_FORM = {
  email: "", full_name: "", username: "", password: "", confirmPassword: "",
  country: "", phoneCountry: "", phone: "", language: "", area: "", amount_lost: "",
  best_time: "", message: "", consent: false, sendVerification: true,
};

function ClientsPage() {
  const { t, language } = useI18n();
  const queryClient = useQueryClient();
  const fetchClients = useServerFn(listClients);
  const invite = useServerFn(inviteUser);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const { data, isLoading, isError } = useQuery({
    queryKey: ["clients", q, status, page],
    queryFn: () => fetchClients({ data: { q, status, page } }),
  });

  const mutation = useMutation({
    mutationFn: () => {
      const phone = form.phone.trim() ? toE164(form.phone, form.phoneCountry || form.country) : "";
      if (form.phone.trim() && !phone) throw new Error(t("cf.phoneInvalid"));
      return invite({ data: {
        email: form.email.trim(), full_name: form.full_name, username: form.username,
        password: form.password, role: "client", sendVerification: form.sendVerification,
        intake: {
          country: form.country, phone, language: form.language, area: form.area,
          amount_lost: form.amount_lost, best_time: form.best_time, message: form.message,
          consent: form.consent,
        },
      } });
    },
    onSuccess: ({ verificationSent }) => {
      if (verificationSent === false) toast.warning(t("um.clientEmailFailed"));
      else toast.success(t(verificationSent ? "um.clientVerificationSent" : "um.createdOk"));
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      setOpen(false);
      setForm(EMPTY_FORM);
      setError("");
    },
    onError: (err) => setError(err?.message || t("dash.inviteFailed")),
  });

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.staffArea")}
        title={t("dash.clients")}
        subtitle={t("a.subtitle")}
        actions={
          <button type="button" onClick={() => setOpen(true)} className={btn.primary}>
            <UserPlus className="h-3.5 w-3.5" />
            {t("um.addClient")}
          </button>
        }
      />

      <TableShell
        headers={[
          t("dash.created"),
          "CID",
          t("dash.name"),
          t("dash.phone"),
          t("dash.email"),
          t("dash.country"),
          t("dash.status"),
          "",
        ]}
        loading={isLoading}
        isEmpty={!isLoading && (isError || data?.items?.length === 0)}
        empty={t("dash.noClients")}
        footer={<Pagination page={data?.page || 1} total={data?.total || 1} onPage={setPage} />}
      >
        {data?.items?.map((client) => (
          <tr key={client.id} className="border-b border-dash-line last:border-b-0 hover:bg-dash-bg/60">
            <td className="px-4 py-3 whitespace-nowrap text-[10.5px] text-navy/45">
              {formatDate(client.created_date)}
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-[11px] tabular-nums text-navy/55">{client.cid}</td>
            <td className="px-4 py-3">
              <Link
                to="/admin/clients/$clientId"
                params={{ clientId: client.id }}
                className="flex items-center gap-1.5 text-[12px] font-medium text-navy hover:text-dash-red"
              >
                {client.full_name || client.user_email}
                {client.is_demo && <DemoBadge />}
              </Link>
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-[11px] tabular-nums text-navy/60">
              {client.phone || "—"}
            </td>
            <td className="px-4 py-3 text-[11px] text-navy/60">{client.user_email}</td>
            <td className="px-4 py-3 text-[11px] text-navy/60">
              {client.country ? (
                <span className="flex items-center gap-1.5">
                  {isStoredCountryCode(client.country) && (
                    <span aria-hidden="true">{flagEmoji(client.country)}</span>
                  )}
                  <span className="truncate">
                    {isStoredCountryCode(client.country)
                      ? countryName(client.country, language)
                      : client.country}
                  </span>
                </span>
              ) : (
                "—"
              )}
            </td>
            <td className="px-4 py-3">
              <StatusBadge namespace="acct" value={client.status || "active"} />
            </td>
            <td className="px-4 py-3 text-right">
              <Link to="/admin/clients/$clientId" params={{ clientId: client.id }}>
                <ChevronRight className="ml-auto h-3.5 w-3.5 text-navy/25" />
              </Link>
            </td>
          </tr>
        ))}
      </TableShell>

      <div className="mt-3">
        <div className="rounded-[4px] border border-dash-line bg-white">
          <Toolbar search={q} onSearch={(value) => { setQ(value); setPage(1); }}>
            <FilterSelect
              value={status}
              onChange={(value) => { setStatus(value); setPage(1); }}
              allLabel={t("dash.allStatuses")}
              options={[
                { value: "active", label: t("dash.statusActive") },
                { value: "suspended", label: t("dash.statusSuspended") },
              ]}
            />
          </Toolbar>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[620px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-[20px] text-navy">{t("um.addClient")}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!form.email.trim() || !form.full_name.trim() || !form.message.trim()) return setError(t("dash.requiredField"));
              if (form.password !== form.confirmPassword) return setError(t("um.passwordMismatch"));
              setError("");
              mutation.mutate();
            }}
            className="space-y-3"
          >
            <Field label={t("dash.name")} required>
              <Input
                required maxLength={120} value={form.full_name}
                onChange={(event) => setForm({ ...form, full_name: event.target.value })}
              />
            </Field>
            <Field label={t("dash.email")} required>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("dash.country")}>
                <CountrySelect value={form.country} onChange={(value) => update("country", value)}
                  placeholder={t("dash.country")} compact />
              </Field>
              <Field label={t("dash.phone")}>
                <PhoneInput country={form.phoneCountry || form.country} phone={form.phone}
                  onCountryChange={(value) => update("phoneCountry", value)}
                  onPhoneChange={(value) => update("phone", value)} compact />
              </Field>
              {[
                ["language", "intakeLanguage", LANGUAGE_OPTIONS],
                ["area", "intakeArea", AREAS],
                ["best_time", "intakeCallTime", CALL_TIMES],
              ].map(([name, label, options]) => (
                <Field key={name} label={t(`um.${label}`)}>
                  <Select value={form[name]} onChange={(event) => update(name, event.target.value)}>
                    <option value="">—</option>
                    {options.map((option) => <option key={option}>{option}</option>)}
                  </Select>
                </Field>
              ))}
              <Field label={t("um.intakeLost")}>
                <Input maxLength={100} value={form.amount_lost} onChange={(event) => update("amount_lost", event.target.value)} />
              </Field>
            </div>
            <Field label={t("um.intakeMessage")} required>
              <Textarea rows={3} required maxLength={6000} value={form.message} onChange={(event) => update("message", event.target.value)} />
            </Field>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={form.consent} onChange={(event) => update("consent", event.target.checked)} />
              {t("um.intakeConsent")}
            </label>
            <Field label={t("um.username")} required>
              <Input value={form.username} required pattern="[A-Za-z0-9._-]{3,40}" autoComplete="off"
                onChange={(event) => setForm({ ...form, username: event.target.value })} />
            </Field>
            <Field label={t("auth.password")} required>
              <Input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })} />
            </Field>
            <Field label={t("um.confirmPassword")} required>
              <Input type="password" autoComplete="new-password" required value={form.confirmPassword}
                onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} />
            </Field>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={form.sendVerification}
                onChange={(event) => update("sendVerification", event.target.checked)} />
              {t("um.sendClientVerification")}
            </label>
            {error && <p className="text-[11px] text-dash-red">{error}</p>}
            <button type="submit" disabled={mutation.isPending} className={`${btn.primary} w-full`}>
              {mutation.isPending ? t("dash.sending") : t("um.save")}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}