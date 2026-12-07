import { AlertTriangle } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { fiat } from "@/lib/crypto-assets";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { btn } from "../primitives";
import { TradingStatement } from "./TradingStatement";

/**
 * The statement exactly as it will be stored, read before anything is written.
 * Closing it leaves the form as it was; the record is only saved on confirm.
 */
export function TradingPreviewDialog({ open, onOpenChange, preview, onSave, saving }) {
  const { t } = useI18n();
  if (!preview) return null;

  const statement = {
    public_id: t("cr.previewDraft"),
    asset: preview.asset,
    client_email: preview.clientEmail || "—",
    case_reference: preview.caseReference || "—",
    transaction_date: preview.from,
    transaction_end_date: preview.to,
    target_amount: preview.capped ? preview.endValue : preview.target,
    trading_history: preview.rows,
    created_date: preview.generatedAt,
  };

  const facts = [
    { label: t("cr.suggestedTrades"), value: String(preview.trades) },
    { label: t("cr.positionLabel"), value: `${preview.position}×` },
    { label: t("cr.profit"), value: fiat(preview.profit, "USD"), tone: "profit" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("cr.previewTitle")}</DialogTitle>
          <p className="text-[11px] leading-relaxed text-navy/50">{t("cr.previewSubtitle")}</p>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {facts.map((fact) => (
            <span
              key={fact.label}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-dash-line bg-dash-bg/60 px-2 py-1"
            >
              <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-navy/40">{fact.label}</span>
              <span
                className={cn(
                  "text-[11.5px] font-semibold tabular-nums",
                  fact.tone === "profit" ? "text-emerald-700" : "text-navy",
                )}
              >
                {fact.value}
              </span>
            </span>
          ))}
        </div>

        {preview.capped && (
          <p className="flex items-start gap-1.5 rounded-[3px] border border-amber-200 bg-amber-50 px-2.5 py-2 text-[10.5px] leading-relaxed text-amber-800">
            <AlertTriangle className="mt-[1px] h-3.5 w-3.5 shrink-0" />
            {t("cr.previewCapped")}
          </p>
        )}

        <TradingStatement record={statement} />

        <DialogFooter className="flex-row items-center justify-end gap-2">
          <button type="button" onClick={() => onOpenChange(false)} className={btn.ghost}>
            {t("dash.cancel")}
          </button>
          <button type="button" onClick={onSave} disabled={saving} className={btn.primary}>
            {saving ? t("dash.saving") : t("cr.previewSave")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}