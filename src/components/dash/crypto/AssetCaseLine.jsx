import { caseTotals } from "@/lib/case-totals";
import { fiat } from "@/lib/crypto-assets";
import { useI18n } from "@/lib/i18n";

/**
 * The cases and records behind one asset card: how many of each the crypto
 * appears on, and what they carry as lost amount and confirmed profit.
 */
export function AssetCaseLine({ records = [] }) {
  const { t } = useI18n();
  if (!records.length) return <p className="mt-1.5 text-[9px] text-navy/35">—</p>;

  const totals = caseTotals(records);
  const cases = new Set(records.map((record) => record.case_id).filter(Boolean)).size;

  return (
    <div className="mt-1.5 space-y-0.5 border-t border-dash-line pt-1.5 text-[9px] leading-relaxed text-navy/45">
      <p>
        {cases} {t("cr.casesTitle")} · {records.length} {t("cr.records")}
      </p>
      <p>
        {t("cr.clientLost")}{" "}
        <span className="font-medium tabular-nums text-navy">{fiat(totals.lost, "USD")}</span>
      </p>
      <p>
        {t("cr.confirmedProfit")}{" "}
        <span className="font-medium tabular-nums text-emerald-700">{fiat(totals.confirmed, "USD")}</span>
      </p>
    </div>
  );
}