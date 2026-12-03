import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { fiat, tokenAmount } from "@/lib/crypto-assets";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDateTime } from "../primitives";
import { AssetIcon } from "./AssetIcon";
import { TradingStatement } from "./TradingStatement";
import { TradingPlanPanel } from "./TradingPlanPanel";
import { EntrySourceBadge, VerificationBadge } from "./badges";

const Row = ({ label, children }) => (
  <div className="flex items-start justify-between gap-4 border-b border-dash-line/70 py-2 last:border-0">
    <dt className="shrink-0 text-[10px] uppercase tracking-[0.1em] text-navy/40">{label}</dt>
    <dd className="min-w-0 text-right text-[11.5px] text-navy">{children}</dd>
  </div>
);

export function RecordDetail({ record: incoming, open, onOpenChange, showInternal = false, onCorrect }) {
  const { t } = useI18n();
  // The panel below saves the record, so the detail follows the saved version.
  const [live, setLive] = useState(incoming);
  useEffect(() => {
    setLive(incoming);
  }, [incoming?.id]);

  const record = live || incoming;
  if (!record) return null;

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t("cr.copied"));
    } catch {
      toast.error(t("dash.errorGeneric"));
    }
  };

  const decimals = record.asset === "USDT" ? 2 : 8;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[15px]">
            <AssetIcon asset={record.asset} size={26} />
            {record.public_id || record.id}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-1.5">
          <VerificationBadge value={record.verification_status} />
          <EntrySourceBadge value={record.entry_source} />
          <span className="inline-flex items-center rounded-[2px] border border-dash-line px-1.5 py-[2px] text-[9px] font-medium uppercase tracking-[0.08em] text-navy/55">
            {t(`cr.t.${record.record_type || "research"}`)}
          </span>
        </div>

        <dl className="mt-1">
          <Row label={t("cr.asset")}>
            {record.asset} · {tokenAmount(record.quantity, decimals)}
          </Row>
          <Row label={t("cr.valueAtRecord")}>
            {fiat(record.original_usd, "USD")} · {fiat(record.original_eur, "EUR")} · {fiat(record.original_gbp, "GBP")}
          </Row>
          <Row label={t("cr.priceAtRecord")}>
            {fiat(record.price_at_creation, "USD")}
            {record.price_source ? ` · ${record.price_source}` : ""}
          </Row>
          <Row label={t("cr.date")}>{formatDateTime(record.transaction_date || record.created_date)}</Row>
          <Row label={t("cr.type")}>{t(`cr.t.${record.record_type || "research"}`)}</Row>
          {record.company && <Row label={t("cr.company")}>{record.company}</Row>}
          {record.bank && <Row label={t("cr.bank")}>{record.bank}</Row>}
          {record.exchange && <Row label={t("cr.exchangeWallet")}>{record.exchange}</Row>}
          {record.case_reference && <Row label={t("cr.case")}>{record.case_reference}</Row>}
          {record.lost_amount > 0 && (
            <Row label={record.record_type === "deposit_withdrawal" ? t("cr.amount") : t("cr.lostAmountBase")}>
              {fiat(record.lost_amount, "USD")}
            </Row>
          )}
          {showInternal && record.target_amount > 0 && (
            <Row label={t("cr.targetAmountBase")}>{fiat(record.target_amount, "USD")}</Row>
          )}
          {!record.is_demo && record.confirmed_amount > 0 &&
            ((record.confirmed_by && record.confirmed_at) || (record.confirmed_evidence_source && record.confirmed_evidence_uri)) && (
              <Row label={t("cr.confirmedAmount")}>{fiat(record.confirmed_amount, "USD")}</Row>
          )}
          {record.unconfirmed_profit > 0 && (
            <Row label={t("cr.unconfirmedProfit")}>{fiat(record.unconfirmed_profit, "USD")}</Row>
          )}
          {record.description && <Row label={t("cr.clientComment")}>{record.description}</Row>}
          {record.supersedes && <Row label={t("cr.supersedes")}>{record.supersedes}</Row>}
          {record.tx_hash && (
            <Row label={t("cr.hash")}>
              <button
                type="button"
                onClick={() => copy(record.tx_hash)}
                className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-navy/70 hover:text-navy"
              >
                <span className="max-w-[220px] truncate">{record.tx_hash}</span>
                <Copy className="h-3 w-3 shrink-0" />
              </button>
            </Row>
          )}
          {record.evidence_source && <Row label={t("cr.evidence")}>{record.evidence_source}</Row>}
          {showInternal && record.internal_comment && (
            <Row label={t("cr.internal")}>
              <span className="text-navy/70">{record.internal_comment}</span>
            </Row>
          )}
        </dl>

        <p className="text-[10px] leading-relaxed text-navy/40">{t("val.disclaimer")}</p>

        {showInternal && record.is_demo ? (
          <TradingPlanPanel key={record.id} record={record} onUpdated={setLive} />
        ) : (
          <>
            {showInternal && <p className="text-[11px] text-navy/60">{t("cr.autoGenerateDemoOnly")}</p>}
            <TradingStatement record={record} />
          </>
        )}

        {onCorrect && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onCorrect(record)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[3px] bg-dash-red px-3 text-[11px] font-semibold text-white transition hover:bg-dash-red/90"
            >
              {t("cr.editRecord")}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}