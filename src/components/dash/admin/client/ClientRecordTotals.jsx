import { fiat } from "@/lib/crypto-assets";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * The two figures the client file carries under the client's name: what they
 * lost and the profit confirmed on their cases, summed from every record.
 */
export function ClientRecordTotals({ balances }) {
  const { t } = useI18n();
  const { totals, currency } = balances;

  const figures = [
    { label: t("cr.clientLost"), value: fiat(totals.lost, currency), tone: "text-navy" },
    { label: t("cr.confirmedProfit"), value: fiat(totals.confirmed, currency), tone: "text-emerald-700" },
  ];

  return (
    <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {figures.map((figure) => (
        <div key={figure.label} className="rounded-[3px] border border-dash-line bg-white px-4 py-2.5">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/40">{figure.label}</p>
          <p className={cn("mt-1 font-heading text-[18px] leading-none tabular-nums", figure.tone)}>
            {figure.value}
          </p>
        </div>
      ))}
    </div>
  );
}