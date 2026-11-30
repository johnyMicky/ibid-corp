import { Card, CardHeader, StatusBadge, formatDate } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { assetMeta, fiat, recordValue, tokenAmount } from "@/lib/crypto-assets";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";

/** Every cryptocurrency entry on the file, newest first, with how far it is evidenced. */
export function TradingHistoryCard({ records, currency }) {
  const { t } = useI18n();

  return (
    <Card>
      <CardHeader title={t("cf.trading")} subtitle={`${records.length}`} />
      {records.length === 0 ? (
        <p className="px-5 py-8 text-center text-[11.5px] text-navy/45">{t("cf.noTrades")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead>
              <tr className="border-b border-dash-line text-[9px] uppercase tracking-[0.14em] text-navy/40">
                <th className="px-5 py-2 font-semibold">{t("cf.date")}</th>
                <th className="px-3 py-2 font-semibold">{t("cf.asset")}</th>
                <th className="px-3 py-2 text-right font-semibold">{t("cf.quantity")}</th>
                <th className="px-3 py-2 text-right font-semibold">{t("cf.value")}</th>
                <th className="px-5 py-2 font-semibold">{t("cf.status")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dash-line">
              {records.map((record) => {
                const meta = assetMeta(record.asset);
                return (
                  <tr key={record.id} className="text-[11.5px]">
                    <td className="whitespace-nowrap px-5 py-2.5 text-navy/60">
                      {formatDate(record.transaction_date || record.created_date)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="flex items-center gap-1.5 font-medium text-navy">
                        <CurrencyMark code={record.asset} size={16} />
                        {record.asset}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-navy">
                      {tokenAmount(record.quantity, meta.decimals)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-navy">
                      <span className="inline-flex items-center justify-end gap-1">
                        <CurrencyMark code={currency} size={11} />
                        {fiat(recordValue(record, currency), currency)}
                      </span>
                    </td>
                    <td className="px-5 py-2.5">
                      <StatusBadge namespace="find" value={record.verification_status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}