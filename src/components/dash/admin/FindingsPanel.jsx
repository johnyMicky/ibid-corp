import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { saveFinding } from "@/lib/case-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, Field, Input, Select, Textarea, btn } from "@/components/dash/primitives";
import { FindingsList } from "@/components/dash/records";

const CATEGORIES = ["client_reported", "documented", "verified", "confirmed_recovery"];
const NEEDS_EVIDENCE = ["verified", "confirmed_recovery"];

export function FindingsPanel({ caseId, findings, documents }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const save = useServerFn(saveFinding);

  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    category: "client_reported",
    summary: "",
    amount: "",
    currency: "EUR",
    evidence: [],
    client_visible: true,
  });

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          case_id: caseId,
          title: form.title,
          category: form.category,
          summary: form.summary,
          amount: form.amount === "" ? 0 : Number(form.amount),
          currency: form.currency,
          evidence_document_ids: form.evidence,
          client_visible: form.client_visible,
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["case", caseId] });
      toast.success(t("a.findingsSaved"));
      setOpen(false);
      setError("");
      setForm({ title: "", category: "client_reported", summary: "", amount: "", currency: "EUR", evidence: [], client_visible: true });
    },
    onError: (err) => setError(err?.message || t("dash.errorGeneric")),
  });

  const needsEvidence = NEEDS_EVIDENCE.includes(form.category);

  return (
    <Card>
      <CardHeader
        title={t("c.findings")}
        subtitle={t("c.findingsBody")}
        action={
          <button type="button" onClick={() => setOpen((value) => !value)} className={btn.small}>
            <Plus className="h-3 w-3" />
            {t("dash.addFinding")}
          </button>
        }
      />

      {open && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!form.title.trim()) return setError(t("dash.requiredField"));
            if (needsEvidence && form.evidence.length === 0) return setError(t("dash.evidenceRequired"));
            setError("");
            mutation.mutate();
          }}
          className="grid gap-3 border-b border-dash-line bg-dash-bg/50 p-5 sm:grid-cols-2"
        >
          <Field label={t("dash.title")} required>
            <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
          </Field>
          <Field label={t("dash.category")}>
            <Select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>{t(`st.find.${item}`)}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("dash.amount")}>
            <Input
              type="number"
              step="0.01"
              value={form.amount}
              onChange={(event) => setForm({ ...form, amount: event.target.value })}
            />
          </Field>
          <Field label={t("dash.currency")}>
            <Input value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label={t("dash.summary")}>
              <Textarea value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} />
            </Field>
          </div>

          <div className="sm:col-span-2">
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

          <label className="flex items-center gap-2 text-[11px] text-navy/60">
            <input
              type="checkbox"
              checked={form.client_visible}
              onChange={(event) => setForm({ ...form, client_visible: event.target.checked })}
            />
            {t("dash.clientVisible")}
          </label>

          {error && <p className="text-[11px] text-dash-red sm:col-span-2">{error}</p>}

          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={mutation.isPending} className={btn.primary}>
              {mutation.isPending ? t("dash.saving") : t("dash.save")}
            </button>
            <button type="button" onClick={() => setOpen(false)} className={btn.ghost}>
              {t("dash.cancel")}
            </button>
          </div>
        </form>
      )}

      <FindingsList findings={findings} showVisibility />
    </Card>
  );
}