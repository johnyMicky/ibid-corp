import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Inbox } from "lucide-react";
import { convertEnquiry, listClientOptions, listEnquiries, updateEnquiry } from "@/lib/admin-fns";
import { countryName, flagEmoji, isStoredCountryCode } from "@/lib/countries";
import { CountrySelect } from "@/components/forms/CountrySelect";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { splitE164, toE164 } from "@/lib/phone";
import { useI18n } from "@/lib/i18n";
import { DemoBadge, Field, Input, PageHeader, Select, StatusBadge, Textarea, btn, formatDate } from "@/components/dash/primitives";
import { FilterSelect, Pagination, TableShell, Toolbar } from "@/components/dash/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const STATUSES = ["new", "contacted", "assessed", "converted", "closed"];

export const Route = createFileRoute("/_authed/admin/enquiries")({
  head: () => ({ meta: [{ title: "Enquiries — IBID-CORP" }] }),
  component: EnquiriesPage,
});

function EnquiriesPage() {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fetchEnquiries = useServerFn(listEnquiries);
  const fetchOptions = useServerFn(listClientOptions);
  const update = useServerFn(updateEnquiry);
  const convert = useServerFn(convertEnquiry);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [active, setActive] = useState(null);
  const [note, setNote] = useState("");
  const [editCountry, setEditCountry] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editPhoneCountry, setEditPhoneCountry] = useState("");
  const [convertForm, setConvertForm] = useState({ title: "", agent_email: "", country: "" });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["enquiries", q, status, page],
    queryFn: () => fetchEnquiries({ data: { q, status, page } }),
  });
  const options = useQuery({ queryKey: ["client-options"], queryFn: () => fetchOptions({ data: {} }) });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["enquiries"] });

  const saveStatus = useMutation({
    mutationFn: (payload) => update({ data: payload }),
    onSuccess: (saved) => {
      invalidate();
      setActive(saved);
      toast.success(t("dash.savedChanges"));
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  const saveConvert = useMutation({
    mutationFn: (payload) => convert({ data: payload }),
    onSuccess: (created) => {
      invalidate();
      toast.success(t("dash.caseCreated"));
      setActive(null);
      navigate({ to: "/admin/cases/$caseId", params: { caseId: created.id } });
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  function openEnquiry(row) {
    const phoneParts = splitE164(row.phone);
    setActive(row);
    setNote(row.internal_note || "");
    setEditCountry(row.country || "");
    setEditPhone(phoneParts.phone || row.phone || "");
    setEditPhoneCountry(phoneParts.country || row.country || "");
    setConvertForm({
      title: row.area || "",
      agent_email: row.assigned_to || "",
      country: row.country || "",
    });
  }

  return (
    <div>
      <PageHeader eyebrow={t("dash.staffArea")} title={t("dash.enquiries")} subtitle={t("a.subtitle")} />

      <TableShell
        headers={[t("dash.name"), t("dash.country"), t("dash.area"), t("dash.amount"), t("dash.status"), t("dash.date"), ""]}
        loading={isLoading}
        isEmpty={!isLoading && (isError || data?.items?.length === 0)}
        empty={t("dash.noEnquiries")}
        footer={<Pagination page={data?.page || 1} total={data?.total || 1} onPage={setPage} />}
      >
        {data?.items?.map((row) => (
          <tr key={row.id} className="border-b border-dash-line last:border-b-0 hover:bg-dash-bg/60">
            <td className="px-4 py-3">
              <p className="flex items-center gap-1.5 text-[12px] font-medium text-navy">
                {row.full_name}
                {row.is_demo && <DemoBadge />}
              </p>
              <p className="text-[10.5px] text-navy/45">{row.email}</p>
              {row.phone && <p className="text-[10.5px] tabular-nums text-navy/45">{row.phone}</p>}
            </td>
            <td className="px-4 py-3 text-[11px] text-navy/60">
              {row.country ? (
                <span className="flex items-center gap-1.5">
                  {isStoredCountryCode(row.country) && <span aria-hidden="true">{flagEmoji(row.country)}</span>}
                  <span className="truncate">
                    {isStoredCountryCode(row.country) ? countryName(row.country, language) : row.country}
                  </span>
                </span>
              ) : (
                "—"
              )}
            </td>
            <td className="px-4 py-3 text-[11px] text-navy/60">{row.area || "—"}</td>
            <td className="px-4 py-3 text-[11px] text-navy/60">{row.amount_lost || "—"}</td>
            <td className="px-4 py-3">
              <StatusBadge namespace="enq" value={row.status} />
            </td>
            <td className="px-4 py-3 text-[10.5px] text-navy/45">{formatDate(row.created_date)}</td>
            <td className="px-4 py-3 text-right">
              <button type="button" onClick={() => openEnquiry(row)} className={btn.small}>
                {t("dash.view")}
              </button>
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
              options={STATUSES.map((item) => ({ value: item, label: t(`st.enq.${item}`) }))}
            />
          </Toolbar>
        </div>
      </div>

      <Dialog open={!!active} onOpenChange={(open) => !open && setActive(null)}>
        <DialogContent className="max-h-[88vh] max-w-[640px] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-heading text-[20px] text-navy">
              <Inbox className="h-4 w-4 text-dash-red" />
              {active?.full_name}
              {active?.is_demo && <DemoBadge />}
            </DialogTitle>
          </DialogHeader>

          {active && (
            <div className="space-y-4">
              <dl className="grid gap-2 text-[11.5px] sm:grid-cols-2">
                <div><dt className="text-navy/40">{t("dash.email")}</dt><dd className="text-navy">{active.email}</dd></div>
                <div><dt className="text-navy/40">{t("dash.phone")}</dt><dd className="text-navy">{active.phone || "—"}</dd></div>
                <div>
                  <dt className="text-navy/40">{t("dash.country")}</dt>
                  <dd className="text-navy">
                    {isStoredCountryCode(active.country)
                      ? countryName(active.country, language)
                      : active.country || "—"}
                  </dd>
                </div>
                <div><dt className="text-navy/40">{t("dash.area")}</dt><dd className="text-navy">{active.area || "—"}</dd></div>
                <div><dt className="text-navy/40">{t("dash.amount")}</dt><dd className="text-navy">{active.amount_lost || "—"}</dd></div>
                <div><dt className="text-navy/40">{t("dash.created")}</dt><dd className="text-navy">{formatDate(active.created_date)}</dd></div>
              </dl>

              <div className="rounded-[3px] bg-dash-bg p-3 text-[11.5px] leading-relaxed text-navy/70">
                {active.message}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("dash.status")}>
                  <Select
                    value={active.status || "new"}
                    onChange={(event) =>
                      saveStatus.mutate({ id: active.id, status: event.target.value, internal_note: note })
                    }
                  >
                    {STATUSES.map((item) => (
                      <option key={item} value={item}>{t(`st.enq.${item}`)}</option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("dash.assignedAgent")}>
                  <Select
                    value={active.assigned_to || ""}
                    onChange={(event) =>
                      saveStatus.mutate({ id: active.id, assigned_to: event.target.value, internal_note: note })
                    }
                  >
                    <option value="">—</option>
                    {(options.data?.staff || []).map((member) => (
                      <option key={member.email} value={member.email}>{member.name}</option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label={t("dash.internalNote")}>
                <Textarea value={note} onChange={(event) => setNote(event.target.value)} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("cf.residence")}>
                  <CountrySelect compact value={editCountry} onChange={setEditCountry} />
                </Field>
                <Field label={t("dash.phone")}>
                  <PhoneInput
                    compact
                    country={editPhoneCountry || editCountry}
                    phone={editPhone}
                    onCountryChange={setEditPhoneCountry}
                    onPhoneChange={setEditPhone}
                  />
                </Field>
              </div>
              <button
                type="button"
                onClick={() => {
                  const e164 = editPhone.trim() ? toE164(editPhone, editPhoneCountry || editCountry) : "";
                  if (editPhone.trim() && !e164) {
                    toast.error(t("cf.phoneInvalid"));
                    return;
                  }
                  saveStatus.mutate({ id: active.id, internal_note: note, country: editCountry, phone: e164 });
                }}
                className={btn.ghost}
              >
                {t("dash.save")}
              </button>

              {active.status !== "converted" && (
                <div className="rounded-[3px] border border-dashed border-dash-line p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-navy/45">
                    {t("dash.convertToCase")}
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label={t("dash.caseTitle")}>
                      <Input
                        value={convertForm.title}
                        onChange={(event) => setConvertForm({ ...convertForm, title: event.target.value })}
                      />
                    </Field>
                    <Field label={t("dash.assignedAgent")}>
                      <Select
                        value={convertForm.agent_email}
                        onChange={(event) => setConvertForm({ ...convertForm, agent_email: event.target.value })}
                      >
                        <option value="">—</option>
                        {(options.data?.staff || []).map((member) => (
                          <option key={member.email} value={member.email}>{member.name}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label={t("dash.country")}>
                      <Input
                        value={convertForm.country}
                        onChange={(event) => setConvertForm({ ...convertForm, country: event.target.value })}
                      />
                    </Field>
                  </div>
                  <button
                    type="button"
                    disabled={saveConvert.isPending}
                    onClick={() => saveConvert.mutate({ id: active.id, ...convertForm })}
                    className={`${btn.primary} mt-3`}
                  >
                    {saveConvert.isPending ? t("dash.saving") : t("dash.convert")}
                  </button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}