import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { saveTransaction } from "@/lib/case-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, Field, Input, Select, Textarea, btn } from "@/components/dash/primitives";
import { TransactionsTable } from "@/components/dash/records";

const STATUSES = ["client_reported", "documented", "verified", "confirmed_recovery"];
const NEEDS_EVIDENCE = ["verified", "confirmed_recovery"];

const EMPTY = {
  reference: "",
  counterparty: "",
  direction: "outgoing",
  currency: "EUR",
  reported_amount: "",
  documented_amount: "",
  verified_amount: "",
  confirmed_recovery_amount: "",
  verification_status: "client_reported",
  evidence: [],
  evidence_note: "",
  transaction_date: "",
};

export function TransactionsPanel({ caseId, transactions, documents, compact }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const save = useServerFn(saveTransaction);

  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY);

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          case_id: caseId,
          reference: form.reference,
          counterparty: form.counterparty,
          direction: form.direction,
          currency: form.currency,
          reported_amount: Number(form.reported_amount) || 0,
          documented_amount: Number(form.documented_amount) || 0,
          verified_amount: Number(form.verified_amount) || 0,
          confirmed_recovery_amount: Number(form.confirmed_recovery_amount) || 0,
          verification_status: form.verification_status,
          evidence_document_ids: form.evidence,
          evidence_note: form.evidence_note,
          transaction_date: form.transaction_date || "",
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["case", caseId] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      toast.success(t("a.transactionSaved"));
      setOpen(false);
      setError("");
      setForm(EMPTY);
    },
    onError: (err) => setError(err?.message || t("dash.errorGeneric")),
  });

  const needsEvidence = NEEDS_EVIDENCE.includes(form.verification_status);

  return (
    <Card>
      <CardHeader
        title={t("dash.tracing")}
        subtitle={t("c.tracingBody")}
        action={
          <button type="button" onClick={() => setOpen((value) => !value)} className={btn.small}>
            <Plus className="h-3 w-3" />
            {t("dash.addTransaction")}
          </button>
        }
      />

      {open && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!form.reference.trim()) return setError(t("dash.requiredField"));
            if (needsEvidence && form.evidence.length === 0) return setError(t("dash.evidenceRequired"));
            setError("");
            mutation.mutate();
          }}
          className="grid gap-3 border-b border-dash-line bg-dash-bg/50 p-5 sm:grid-cols-3"
        >
          <Field label={t("dash.reference")} required>
            <Input value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} />
          </Field>
          <Field label={t("dash.counterparty")}>
            <Input value={form.counterparty} onChange={(event) => setForm({ ...form, counterparty: event.target.value })} />
          </Field>
          <Field label={t("dash.transactionDate")}>
            <Input
              type="date"
              value={form.transaction_date}
              onChange={(event) => setForm({ ...form, transaction_date: event.target.value })}
            />
          </Field>
          <Field label={t("dash.reportedAmount")}>
            <Input
              type="number"
              step="0.01"
              value={form.reported_amount}
              onChange={(event) => setForm({ ...form, reported_amount: event.target.value })}
            />
          </Field>
          <Field label={t("dash.documentedAmount")}>
            <Input
              type="number"
              step="0.01"
              value={form.documented_amount}
              onChange={(event) => setForm({ ...form, documented_amount: event.target.value })}
            />
          </Field>
          <Field label={t("dash.verifiedAmount")}>
            <Input
              type="number"
              step="0.01"
              value={form.verified_amount}
              onChange={(event) => setForm({ ...form, verified_amount: event.target.value })}
            />
          </Field>
          <Field label={t("dash.confirmedRecovery")}>
            <Input
              type="number"
              step="0.01"
              value={form.confirmed_recovery_amount}
              onChange={(event) => setForm({ ...form, confirmed_recovery_amount: event.target.value })}
            />
          </Field>
          <Field label={t("dash.currency")}>
            <Input value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })} />
          </Field>
          <Field label={t("dash.status")}>
            <Select
              value={form.verification_status}
              onChange={(event) => setForm({ ...form, verification_status: event.target.value })}
            >
              {STATUSES.map((item) => (
                <option key={item} value={item}>{t(`st.find.${item}`)}</option>
              ))}
            </Select>
          </Field>

          <div className="sm:col-span-3">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
              {t("dash.evidence")} {needsEvidence && <span className="text-dash-red">*</span>}
            </p>
            {documents.length === 0 ? (
              <p className="text-[10.5px] text-navy/45">{t("dash.noDocuments")}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {documents.map((document) => {
                  const checked = form.evidence.includes(document.id);
                  return (
                    <label
                      key={document.id}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-[3px] border px-2 py-1 text-[10.5px] ${
                        checked ? "border-dash-navy bg-white text-navy" : "border-dash-line bg-white text-navy/55"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            evidence: event.target.checked
                              ? [...form.evidence, document.id]
                              : form.evidence.filter((id) => id !== document.id),
                          })
                        }
                      />
                      {document.name}
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="sm:col-span-3">
            <Field label={t("dash.notes")}>
              <Textarea
                value={form.evidence_note}
                onChange={(event) => setForm({ ...form, evidence_note: event.target.value })}
                className="min-h-[52px]"
              />
            </Field>
          </div>

          {error && <p className="text-[11px] text-dash-red sm:col-span-3">{error}</p>}

          <div className="flex gap-2 sm:col-span-3">
            <button type="submit" disabled={mutation.isPending} className={btn.primary}>
              {mutation.isPending ? t("dash.saving") : t("dash.save")}
            </button>
            <button type="button" onClick={() => setOpen(false)} className={btn.ghost}>
              {t("dash.cancel")}
            </button>
          </div>
        </form>
      )}

      <TransactionsTable transactions={transactions} showCase={!!compact} />
    </Card>
  );
}