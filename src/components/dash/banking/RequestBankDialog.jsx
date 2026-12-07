import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { applicationClient } from "@/api/applicationClient";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { requestBankAccount } from "@/lib/bank-fns";
import { bankSchemeFor } from "@/lib/bank-formats";
import { btn, Field, Input, Select, Spinner, Textarea } from "@/components/dash/primitives";
import { CountrySelect } from "@/components/forms/CountrySelect";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { dialCodeFor } from "@/lib/countries";
import { DocumentTile } from "@/components/dash/banking/DocumentTile";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Check, IdCard, Landmark, ReceiptText, Send } from "lucide-react";
import { cn } from "@/lib/utils";

const RANGES = ["under_50k", "50k_250k", "250k_1m", "1m_5m", "over_5m"];
const DOCUMENTS = ["passport", "national_id", "driving_licence", "proof_of_address"];
const OCCUPATIONS = ["employed", "unemployed", "retired", "student", "self_employed"];
const MAX_FILE = 10 * 1024 * 1024;

const EMPTY = {
  fullName: "",
  email: "",
  phone: "",
  country: "",
  citizenship: "",
  phoneCountry: "",
  occupation: "",
  balanceRange: "under_50k",
  sourceOfFunds: "",
  documentType: "passport",
  notes: "",
};

function Step({ index, label, children }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-[2px] bg-dash-navy text-[9.5px] font-semibold text-white">
          {index}
        </span>
        <span className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-navy/55">{label}</span>
        <span className="h-px flex-1 bg-dash-line" />
      </div>
      {children}
    </section>
  );
}

/** The application form for a crypto-friendly bank account. */
export function RequestBankDialog({ readOnly = false }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const send = useServerFn(requestBankAccount);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [identity, setIdentity] = useState(null);
  const [funds, setFunds] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const identityRef = useRef(null);
  const fundsRef = useRef(null);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const start = () => {
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || user?.full_name || "",
      email: prev.email || user?.email || "",
    }));
    setError("");
    setSent(false);
    setOpen(true);
  };

  const pick = (setter) => (event) => {
    const picked = event.target.files?.[0];
    if (!picked) return;
    if (picked.size > MAX_FILE) {
      setter(null);
      setError(t("bk.fileTooLarge"));
      return;
    }
    setter(picked);
    setError("");
  };

  const submit = async () => {
    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.country ||
      !form.citizenship ||
      !form.phoneCountry ||
      !form.occupation ||
      !form.sourceOfFunds.trim() ||
      !identity ||
      !funds
    ) {
      setError(t("bk.missing"));
      return;
    }
    if (!confirmed) {
      setError(t("bk.declarationRequired"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const [identityFile, fundsFile] = await Promise.all([
        applicationClient.integrations.Core.UploadPrivateFile({ file: identity }),
        applicationClient.integrations.Core.UploadPrivateFile({ file: funds }),
      ]);
      const dial = dialCodeFor(form.phoneCountry);
      await send({
        data: {
          ...form,
          phone: dial ? `+${dial} ${form.phone.trim()}` : form.phone.trim(),
          documentUri: identityFile.file_uri,
          documentName: identity.name,
          fundsUri: fundsFile.file_uri,
          fundsName: funds.name,
        },
      });
      queryClient.invalidateQueries({ queryKey: ["bank-requests"] });
      setSent(true);
    } catch (err) {
      setError(err?.message || t("bk.failed"));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setForm(EMPTY);
    setIdentity(null);
    setFunds(null);
    setConfirmed(false);
    setError("");
  };

  return (
    <>
      <button type="button" onClick={start} className={btn.primary}>
        <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
        {t("bk.requestCta")}
      </button>

      <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <DialogContent className="max-w-[680px] gap-0 overflow-hidden rounded-[3px] border-0 p-0">
          <div className="bg-dash-navy px-6 py-4 text-white">
            <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-white/45">{t("bk.eyebrow")}</p>
            <DialogHeader className="mt-1.5 space-y-1">
              <DialogTitle className="font-heading text-[21px] leading-tight text-white">
                {t("bk.formTitle")}
              </DialogTitle>
              <DialogDescription className="text-[11px] leading-relaxed text-white/60">
                {t("bk.formIntro")}
              </DialogDescription>
            </DialogHeader>
          </div>

          {!sent ? (
            <div className="max-h-[72vh] space-y-5 overflow-y-auto px-6 py-5">
              <Step index="1" label={t("bk.stepApplicant")}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t("bk.fullName")} required>
                    <Input value={form.fullName} maxLength={120} onChange={set("fullName")} autoComplete="name" />
                  </Field>
                  <Field label={t("bk.email")} required>
                    <Input type="email" value={form.email} maxLength={160} onChange={set("email")} autoComplete="email" />
                  </Field>
                  <Field label={t("bk.phone")} required>
                    <PhoneInput
                      country={form.phoneCountry}
                      phone={form.phone}
                      onCountryChange={(code) => setForm((prev) => ({ ...prev, phoneCountry: code }))}
                      onPhoneChange={(value) => setForm((prev) => ({ ...prev, phone: value }))}
                      compact
                    />
                  </Field>
                  <Field label={t("bk.country")} required>
                    <CountrySelect
                      value={form.country}
                      onChange={(code) => setForm((prev) => ({ ...prev, country: code, phoneCountry: code }))}
                      compact
                    />
                  </Field>
                  <Field label={t("bk.citizenship")} required>
                    <CountrySelect
                      value={form.citizenship}
                      onChange={(code) =>
                        setForm((prev) => ({
                          ...prev,
                          citizenship: code,
                          phoneCountry: prev.phoneCountry || code,
                        }))
                      }
                      compact
                    />
                  </Field>
                </div>
                {form.country && (
                  <p className="rounded-[3px] border-l-2 border-dash-navy bg-surface px-3 py-2 text-[10.5px] leading-relaxed text-navy/60">
                    {bankSchemeFor(form.country) === "iban" ? t("bk.ibanNote") : t("bk.swiftNote")}
                  </p>
                )}
              </Step>

              <Step index="2" label={t("bk.stepProfile")}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t("bk.occupation")} required>
                    <Select value={form.occupation} onChange={set("occupation")}>
                      <option value="" disabled>
                        {t("bk.occSelect")}
                      </option>
                      {OCCUPATIONS.map((item) => (
                        <option key={item} value={item}>
                          {t(`bk.occ_${item}`)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={t("bk.range")} required>
                    <Select value={form.balanceRange} onChange={set("balanceRange")}>
                      {RANGES.map((range) => (
                        <option key={range} value={range}>
                          {t(`bk.range_${range}`)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label={t("bk.sourceOfFunds")} hint={t("bk.sourceOfFundsHint")} required>
                  <Textarea value={form.sourceOfFunds} maxLength={1000} onChange={set("sourceOfFunds")} />
                </Field>
              </Step>

              <Step index="3" label={t("bk.stepDocuments")}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-3">
                    <Field label={t("bk.documentType")} required>
                      <Select value={form.documentType} onChange={set("documentType")}>
                        {DOCUMENTS.map((doc) => (
                          <option key={doc} value={doc}>
                            {t(`bk.doc_${doc}`)}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <DocumentTile
                      label={t("bk.document")}
                      hint={t("bk.documentHint")}
                      fileName={identity?.name}
                      onPick={pick(setIdentity)}
                      inputRef={identityRef}
                      icon={IdCard}
                    />
                  </div>
                  <DocumentTile
                    label={t("bk.fundsDocument")}
                    hint={t("bk.fundsHint")}
                    fileName={funds?.name}
                    onPick={pick(setFunds)}
                    inputRef={fundsRef}
                    icon={ReceiptText}
                  />
                </div>
              </Step>

              <Step index="4" label={t("bk.stepDeclaration")}>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-[3px] border border-dash-line bg-surface px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(event) => setConfirmed(event.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[hsl(var(--dash-navy))]"
                  />
                  <span className="text-[11px] leading-relaxed text-navy/70">{t("bk.declaration")}</span>
                </label>
                <Field label={t("bk.notes")}>
                  <Textarea value={form.notes} maxLength={500} onChange={set("notes")} />
                </Field>
              </Step>

              {error && <p className="text-[11px] text-dash-red">{error}</p>}

              {readOnly && (
                <p className="rounded-[3px] border border-dashed border-amber-300 bg-amber-50 px-3 py-2 text-[10.5px] leading-relaxed text-amber-800">
                  {t("ac.previewOnly")}
                </p>
              )}

              <button
                type="button"
                onClick={submit}
                disabled={busy || readOnly}
                className={cn(btn.primary, "w-full")}
              >
                {busy ? <Spinner /> : <Send className="h-3.5 w-3.5" aria-hidden="true" />}
                {busy ? t("bk.sending") : t("bk.submit")}
              </button>
            </div>
          ) : (
            <div className="px-6 py-6 text-center">
              <span className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700">
                <Check className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3 font-heading text-[18px] text-navy">{t("bk.sent")}</p>
              <p className="mx-auto mt-1 max-w-[340px] text-[11px] leading-relaxed text-navy/50">{t("bk.sentBody")}</p>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  reset();
                }}
                className={cn(btn.ghost, "mt-4 w-full")}
              >
                {t("bk.close")}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}