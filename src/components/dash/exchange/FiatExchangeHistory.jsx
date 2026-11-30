import { Landmark } from "lucide-react";
import { Card, CardHeader, EmptyState, ErrorState, Loading, formatDate } from "@/components/dash/primitives";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { useI18n } from "@/lib/i18n";
import { fiat, tokenAmount } from "@/lib/crypto-assets";
import { cryptoDecimals } from "@/lib/crypto-catalog";
import { cn } from "@/lib/utils";

const TONE = {
  requested: "border-amber-200 bg-amber-50 text-amber-700",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  declined: "border-red-200 bg-red-50 text-red-700",
};

const COLUMNS = [
  ["ex.colDate", "text-left"],
  ["fx.colBank", "text-left"],
  ["ex.colSent", "text-right"],
  ["ex.colReceived", "text-right"],
  ["ex.statusLabel", "text-right"],
];

/** Every fiat exchange the client asked for, newest first. */
export function FiatExchangeHistory({ requests = [], isLoading, isError, onRetry }) {
  const { t } = useI18n();

  return (
    <Card>
      <CardHeader title={t("fx.historyTitle")} subtitle={t("fx.historySubtitle")} />

      {isLoading && (
        <div className="p-5">
          <Loading rows={2} />
        </div>
      )}
      {isError && <ErrorState onRetry={onRetry} />}
      {!isLoading && !isError && requests.length === 0 && (
        <EmptyState icon={Landmark} title={t("fx.historyEmpty")} body={t("fx.historyEmptyBody")} />
      )}

      {requests.length > 0 && (
        <>
          <div className="hidden grid-cols-[92px_minmax(0,1fr)_150px_150px_110px] items-center gap-4 border-b border-dash-line px-5 py-2 sm:grid">
            {COLUMNS.map(([key, align]) => (
              <span
                key={key}
                className={cn("text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40", align)}
              >
                {t(key)}
              </span>
            ))}
          </div>
          <ul className="divide-y divide-dash-line">
            {requests.map((row) => (
              <li
                key={row.id}
                className="grid grid-cols-1 gap-x-4 gap-y-1.5 px-5 py-3 sm:grid-cols-[92px_minmax(0,1fr)_150px_150px_110px] sm:items-center"
              >
                <span className="text-[11px] tabular-nums text-navy/55">{formatDate(row.created_date)}</span>

                <div className="min-w-0">
                  <p className="truncate text-[12px] text-navy">{row.bank_name || "—"}</p>
                  <p className="truncate text-[10.5px] text-navy/45">
                    {row.from_account}
                    {row.reference ? ` · ${row.reference}` : ""}
                  </p>
                </div>

                <span className="flex items-center gap-1.5 text-[12px] tabular-nums text-navy sm:justify-end">
                  <CurrencyMark code={row.from_asset} size={13} />
                  {tokenAmount(row.from_amount, cryptoDecimals(row.from_asset))} {row.from_asset}
                </span>

                <span className="flex items-center gap-1.5 text-[12px] tabular-nums text-navy sm:justify-end">
                  <CurrencyMark code={row.currency} size={13} />
                  {fiat(row.fiat_amount, row.currency)}
                </span>

                <span className="sm:text-right">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9.5px] font-medium uppercase tracking-[0.08em]",
                      TONE[row.status] || TONE.requested,
                    )}
                  >
                    {t(`ex.status_${row.status}`)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}