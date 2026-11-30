import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { applicationClient } from "@/api/applicationClient";
import { useI18n } from "@/lib/i18n";
import { reviewBankRequest } from "@/lib/bank-fns";
import { bankSchemeFor, usesSortCode } from "@/lib/bank-formats";
import { countryName } from "@/lib/countries";
import { btn, Field, Input, Select, Spinner } from "@/components/dash/primitives";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";

const CURRENCIES = ["USD", "EUR", "GBP"];
const OCCUPATIONS = ["employed", "unemployed", "retired", "student", "self_employed"];

/** The desk records the bank it found, or declines the application. */
export function BankReviewDialog({ request, open, onOpenChange }) {
  const { t, language } = useI18n();
  const queryClient = useQueryClient();
  const save = useServerFn(reviewBankRequest);

  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const source = form || request;
  const scheme = bankSchemeFor(source?.country);
  const set = (key) => (event) => setForm((prev) => ({ ...(prev || request), [key]: event.target.value }));

  const openDocument = async (uri) => {
    if (!uri) return;
    const { signed_url } = await applicationClient.integrations.Core.CreateFileSignedUrl({ file_uri: uri });
    window.open(signed_url, "_blank", "noopener,noreferrer");
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await save({
        data: {
          id: request.id,
          status: source.status || "searching",
          bankName: source.bank_name || "",
          accountHolder: source.account_holder || "",
          accountNumber: source.account_number || "",
          sortCode: source.sort_code || "",
          iban: source.iban || "",
          bicSwift: source.bic_swift || "",
          currency: source.currency || "USD",
        },
      });
      queryClient.invalidateQueries({ queryKey: ["bank-requests"] });
      onOpenChange(false);
      setForm(null);
    } catch (err) {
      setError(err?.message || t("dash.errorGeneric"));
    } finally {
      setBusy(false);
    }
  };

  if (!request) return null;

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-w-[600px] gap-0 rounded-[3px] p-0">
        <div className="bg-dash-navy px-6 py-4 text-white">
          <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-white/45">{t("bk.eyebrow")}</p>
          <DialogHeader className="mt-1.5 space-y-1">
            <DialogTitle className="font-heading text-[19px] leading-tight text-white">{t("bk.reviewTitle")}</DialogTitle>
            <DialogDescription className="text-[11px] leading-relaxed text-white/60">
              {request.client_name || request.client_email} · {request.reference || ""}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="max-h-[74vh] space-y-4 overflow-y-auto px-5 py-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-[3px] border border-dash-line bg-white px-3 py-2.5">
            {[
              [t("bk.fullName"), request.full_name],
              [t("bk.country"), request.country ? countryName(request.country, language) : ""],
              [t("bk.citizenship"), request.citizenship ? countryName(request.citizenship, language) : ""],
              [t("bk.email"), request.email],
              [t("bk.phone"), request.phone],
              [
                t("bk.occupation"),
                request.occupation
                  ? OCCUPATIONS.includes(request.occupation)
                    ? t(`bk.occ_${request.occupation}`)
                    : request.occupation
                  : "",
              ],
              [t("bk.range"), request.balance_range ? t(`bk.range_${request.balance_range}`) : ""],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-navy/40">{label}</dt>
                  <dd className="mt-0.5 truncate text-[11.5px] text-navy">{value}</dd>
                </div>
              ))}
          </dl>

          {request.source_of_funds && (
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-navy/40">{t("bk.sourceOfFunds")}</p>
              <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-navy/70">
                {request.source_of_funds}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {request.document_uri && (
              <button type="button" onClick={() => openDocument(request.document_uri)} className={btn.small}>
                <FileText className="h-3 w-3" aria-hidden="true" />
                {t("bk.document")}
                {request.document_name ? ` · ${request.document_name}` : ""}
              </button>
            )}
            {request.funds_uri && (
              <button type="button" onClick={() => openDocument(request.funds_uri)} className={btn.small}>
                <FileText className="h-3 w-3" aria-hidden="true" />
                {t("bk.fundsDocument")}
                {request.funds_name ? ` · ${request.funds_name}` : ""}
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("bk.statusLabel")}>
              <Select value={source.status || "searching"} onChange={set("status")}>
                <option value="searching">{t("bk.status_searching")}</option>
                <option value="approved">{t("bk.status_approved")}</option>
                <option value="declined">{t("bk.status_declined")}</option>
              </Select>
            </Field>
            <Field label={t("bk.bankName")}>
              <Input value={source.bank_name || ""} maxLength={120} onChange={set("bank_name")} />
            </Field>
            <Field label={t("bk.accountHolder")}>
              <Input value={source.account_holder || ""} maxLength={120} onChange={set("account_holder")} />
            </Field>
            <Field label={t("bk.currency")}>
              <Select value={source.currency || "USD"} onChange={set("currency")}>
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </Select>
            </Field>
            {scheme === "iban" ? (
              <Field label={t("bk.iban")}>
                <Input value={source.iban || ""} maxLength={40} onChange={set("iban")} />
              </Field>
            ) : (
              <Field label={t("bk.accountNumber")}>
                <Input value={source.account_number || ""} maxLength={40} onChange={set("account_number")} />
              </Field>
            )}
            <Field label={t("bk.bic")}>
              <Input value={source.bic_swift || ""} maxLength={20} onChange={set("bic_swift")} />
            </Field>
            {usesSortCode(request.country) && (
              <Field label={t("bk.sortCode")}>
                <Input value={source.sort_code || ""} maxLength={20} onChange={set("sort_code")} />
              </Field>
            )}
          </div>

          {error && <p className="text-[11px] text-dash-red">{error}</p>}

          <div className="flex items-center gap-2">
            <button type="button" onClick={submit} disabled={busy} className={cn(btn.primary, "flex-1")}>
              {busy ? <Spinner /> : null}
              {busy ? t("dash.saving") : t("bk.save")}
            </button>
            <button type="button" onClick={() => onOpenChange(false)} className={btn.ghost}>
              {t("dash.cancel")}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}