import { applicationClient } from "@/api/applicationClient";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { updateRecordAmounts } from "@/lib/crypto-fns";
import { useI18n } from "@/lib/i18n";
import { fiat } from "@/lib/crypto-assets";
import { statementTotals } from "@/lib/trading-totals";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, btn } from "../primitives";
import { AssetIcon } from "./AssetIcon";

/**
 * Staff can correct the reported figures and document a confirmed amount.
 */
export function CaseAmountsDialog({ open, onOpenChange, matter, onSaved }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const save = useServerFn(updateRecordAmounts);
  const [values, setValues] = useState({});
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [evidenceFile, setEvidenceFile] = useState(null);

  const records = matter?.records || [];

  useEffect(() => {
    if (!open) return;
    setError("");
    setReason("");
    setEvidenceFile(null);
    setValues(
      Object.fromEntries(
        records.map((record) => [
          record.id,
          {
            lost: record.lost_amount ? String(record.lost_amount) : "",
            confirmed: record.confirmed_amount ? String(record.confirmed_amount) : "",
            departmentConfirmed: false,
            unconfirmed: record.unconfirmed_profit ? String(record.unconfirmed_profit) : "",
          },
        ]),
      ),
    );
  }, [open, matter?.id]);

  const setField = (id, field, value) =>
    setValues((current) => ({ ...current, [id]: { ...current[id], [field]: value, ...(field === "confirmed" && { departmentConfirmed: false }) } }));

  const mutation = useMutation({
    mutationFn: async () => {
      if (reason.trim().length < 5) throw new Error(t("cr.reasonRequired"));
      const changed = records.filter((record) => {
        const current = values[record.id] || {};
        return (
          (Number(current.lost) || 0) !== (Number(record.lost_amount) || 0) ||
          (Number(current.confirmed) || 0) !== (Number(record.confirmed_amount) || 0) ||
          (Number(current.unconfirmed) || 0) !== (Number(record.unconfirmed_profit) || 0)
        );
      });
      if (changed.some((record) => {
        const current = values[record.id];
        const confirmed = Number(current.confirmed) || 0;
        return confirmed > 0 && confirmed !== (record.confirmed_amount ?? 0) && !current.departmentConfirmed;
      })) throw new Error(t("cr.departmentConfirmed"));
      if (!evidenceFile && changed.some((record) => {
        const current = values[record.id];
        return !record.is_demo && !record.evidence_uri &&
          ((Number(current.lost) || 0) !== (Number(record.lost_amount) || 0) ||
           (Number(current.unconfirmed) || 0) !== (Number(record.unconfirmed_profit) || 0));
      })) {
        throw new Error(t("val.evidenceRequired"));
      }
      const evidence = changed.length && evidenceFile
        ? await applicationClient.integrations.Core.UploadPrivateFile({ file: evidenceFile }) : null;
      for (const record of changed) {
        const current = values[record.id] || {};
        await save({
          data: {
            id: record.id,
            lostAmount: Number(current.lost) || 0,
            confirmedAmount: Number(current.confirmed) || 0,
            departmentConfirmed: current.departmentConfirmed ? true : undefined,
            unconfirmedProfit: Number(current.unconfirmed) || 0,
            reason: reason.trim(),
            evidenceUri: evidence?.file_uri,
          },
        });
      }
      return changed.length;
    },
    onSuccess: (count) => {
      ["client", "client-preview", "accounts", "crypto-records", "crypto-history", "case-ledger", "portfolio"].forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      );
      toast.success(count ? t("cr.amountsSaved") : t("cr.amountsUnchanged"));
      onOpenChange(false);
      onSaved?.();
    },
    onError: (err) => setError(err?.message || t("dash.errorGeneric")),
  });

  if (!matter) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-[14px]">{t("cr.amountsTitle")}</DialogTitle>
        </DialogHeader>

        <p className="truncate text-[11px] text-navy/50">
          {matter.title || matter.reference}
          <span className="ml-1.5 font-mono text-[10px] text-navy/35">{matter.reference}</span>
        </p>
        <p className="-mt-2 text-[10px] leading-relaxed text-navy/40">{t("cr.amountsHint")}</p>

        <div className="max-h-[52vh] space-y-3 overflow-y-auto pr-1">
          {records.length === 0 && <p className="text-[11px] text-navy/45">{t("cr.noRecords")}</p>}
          {records.map((record) => {
            const current = values[record.id] || {};
            const profit = statementTotals(record.trading_history || []).profit;
            return (
              <div key={record.id} className="rounded-[3px] border border-dash-line p-3">
                <div className="flex items-center gap-2">
                  <AssetIcon asset={record.asset} size={20} />
                  <span className="min-w-0 flex-1 truncate text-[11px] text-navy">
                    {record.public_id || record.id} · {t(`cr.t.${record.record_type || "research"}`)}
                  </span>
                  <span className="shrink-0 text-[10px] text-navy/45">
                    {t("cr.profit")}: <span className="font-medium tabular-nums text-emerald-700">{fiat(profit, "USD")}</span>
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Field label={t("cr.lostAmountBase")}>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={current.lost ?? ""}
                      onChange={(event) => setField(record.id, "lost", event.target.value)}
                      placeholder="0.00"
                    />
                  </Field>
                  <Field label={t("cr.confirmedAmount")} hint={record.target_amount > 0 ? `${t("cr.targetAmountBase")}: ${fiat(record.target_amount, "USD")}` : undefined}>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={current.confirmed ?? ""}
                      onChange={(event) => setField(record.id, "confirmed", event.target.value)}
                      placeholder="0.00"
                    />
                  </Field>
                  {Number(current.confirmed) > 0 && Number(current.confirmed) !== (record.confirmed_amount ?? 0) && (
                    <label className="flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={Boolean(current.departmentConfirmed)}
                        onChange={(event) => setField(record.id, "departmentConfirmed", event.target.checked)} />
                      {t("cr.departmentConfirmed")}
                    </label>
                  )}
                  <Field label={t("cr.unconfirmedProfit")}>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={current.unconfirmed ?? ""}
                      onChange={(event) => setField(record.id, "unconfirmed", event.target.value)}
                      placeholder="0.00"
                    />
                  </Field>
                </div>
              </div>
            );
          })}
        </div>

        <Field label={t("cr.correctionReason")} hint={t("cr.amountCorrectionHint")} required>
          <Input
            type="text"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t("cr.correctionPlaceholder")}
          />
        </Field>

        <Field label={t("um.supportingDocument")}>
          <Input type="file" onChange={(event) => setEvidenceFile(event.target.files?.[0] || null)} />
        </Field>

        {error && <p className="text-[11px] leading-relaxed text-dash-red">{error}</p>}

        <DialogFooter className="flex-row items-center justify-end gap-2">
          <button type="button" onClick={() => onOpenChange(false)} className={btn.ghost}>
            {t("dash.cancel")}
          </button>
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !records.length || reason.trim().length < 5}
            className={btn.primary}
          >
            {mutation.isPending ? t("dash.saving") : t("val.save")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}