import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { updateCase } from "@/lib/admin-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, Field, Input, Select, Textarea, btn } from "@/components/dash/primitives";

const RISK_LEVELS = ["no_risk", "low", "medium", "high"];
const RISK_LABELS = { high: "bk.riskHigh", medium: "bk.riskMedium", low: "bk.riskLow", no_risk: "bk.riskNoRisk" };

const STATUSES = [
  "new",
  "assessment",
  "awaiting_documents",
  "document_review",
  "investigation",
  "tracing",
  "report_preparation",
  "completed",
  "closed",
];

export function CaseEditor({ record, staff, isAdmin }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const save = useServerFn(updateCase);

  const [form, setForm] = useState({});
  useEffect(() => {
    setForm({
      status: record.status || "new",
      risk_level: record.risk_level || "no_risk",
      progress: record.progress ?? 0,
      agent_email: record.agent_email || "",
      latest_update: record.latest_update || "",
      findings_summary: record.findings_summary || "",
      client_notes: record.client_notes || "",
      internal_notes: record.internal_notes || "",
    });
  }, [record]);

  const mutation = useMutation({
    mutationFn: () => save({ data: { id: record.id, ...form, progress: Number(form.progress) || 0 } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["case", record.id] });
      queryClient.invalidateQueries({ queryKey: ["cases"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      toast.success(t("dash.caseUpdated"));
    },
    onError: (err) => toast.error(err?.message || t("dash.errorGeneric")),
  });

  return (
    <Card>
      <CardHeader title={t("a.caseDetail")} subtitle={t("dash.caseUpdated")} />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
        className="grid gap-3 p-5 sm:grid-cols-2"
      >
        <Field label={t("dash.status")}>
          <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
            {STATUSES.map((item) => (
              <option key={item} value={item}>{t(`st.case.${item}`)}</option>
            ))}
          </Select>
        </Field>
        <Field label={t("bk.risk")}>
          <Select
            value={form.risk_level}
            onChange={(event) => setForm({ ...form, risk_level: event.target.value })}
          >
            {RISK_LEVELS.map((item) => (
              <option key={item} value={item}>{t(RISK_LABELS[item])}</option>
            ))}
          </Select>
        </Field>
        <Field label={t("dash.progress")}>
          <Input
            type="number"
            min={0}
            max={100}
            value={form.progress}
            onChange={(event) => setForm({ ...form, progress: event.target.value })}
          />
        </Field>
        {isAdmin && (
          <Field label={t("dash.assignedAgent")}>
            <Select
              value={form.agent_email}
              onChange={(event) => setForm({ ...form, agent_email: event.target.value })}
            >
              <option value="">—</option>
              {(staff || []).map((member) => (
                <option key={member.email} value={member.email}>{member.name}</option>
              ))}
            </Select>
          </Field>
        )}
        <Field label={t("dash.latestUpdate")} hint={t("dash.clientVisible")}>
          <Textarea
            value={form.latest_update}
            onChange={(event) => setForm({ ...form, latest_update: event.target.value })}
            className="min-h-[60px]"
          />
        </Field>
        <Field label={t("dash.summary")} hint={t("dash.clientVisible")}>
          <Textarea
            value={form.findings_summary}
            onChange={(event) => setForm({ ...form, findings_summary: event.target.value })}
            className="min-h-[60px]"
          />
        </Field>
        <Field label={t("dash.clientNotes")} hint={t("dash.clientVisible")}>
          <Textarea
            value={form.client_notes}
            onChange={(event) => setForm({ ...form, client_notes: event.target.value })}
            className="min-h-[60px]"
          />
        </Field>
        <Field label={t("dash.internalNotes")} hint={t("dash.internalOnly")}>
          <Textarea
            value={form.internal_notes}
            onChange={(event) => setForm({ ...form, internal_notes: event.target.value })}
            className="min-h-[60px]"
          />
        </Field>
        <div className="sm:col-span-2">
          <button type="submit" disabled={mutation.isPending} className={btn.primary}>
            {mutation.isPending ? t("dash.saving") : t("dash.save")}
          </button>
        </div>
      </form>
    </Card>
  );
}