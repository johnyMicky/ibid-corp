import { Repeat } from "lucide-react";
import { Card, CardHeader, EmptyState, ErrorState, Loading, formatDate } from "@/components/dash/primitives";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { useI18n } from "@/lib/i18n";
import { tokenAmount } from "@/lib/crypto-assets";
import { cryptoDecimals } from "@/lib/crypto-catalog";
import { cn } from "@/lib/utils";

const TONE = {
  requested: "border-amber-200 bg-amber-50 text-amber-700",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  declined: "border-red-200 bg-red-50 text-red-700",
};

const COLUMNS = [
  ["ex.colDate", "text-left"],
  ["ex.colPair", "text-left"],
  ["ex.colSent", "text-right"],
  ["ex.colReceived", "text-right"],
  ["ex.statusLabel", "text-right"],
];

/** Every exchange the client asked for, newest first, with the desk's verdict. */
export function ExchangeHistory({ requests = [], isLoading, isError, onRetry }) {
  const { t } = useI18n();

  return (
    <Card className="mt-4">
      <CardHeader title={t("ex.historyTitle")} subtitle={t("ex.historySubtitle")} />

      {isLoading && (
        <div className="p-5">
          <Loading rows={2} />
        </div>
      )}
      {isError && <ErrorState onRetry={onRetry} />}
      {!isLoading && !isError && requests.length === 0 && (
        <EmptyState icon={Repeat} title={t("ex.historyEmpty")} body={t("ex.historyEmptyBody")} />
      )}

      {requests.length > 0 && (
        <>
          <div className="hidden grid-cols-[92px_minmax(0,1fr)_150px_150px_110px] items-center gap-4 border-b border-dash-line px-5 py-2 sm:grid">
            {COLUMNS.map(([key, align]) => (
              <span key={key} className={cn("text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40", align)}>
                {t(key)}
              </span>
            ))}
          </div>
          <ul className="divide-y divide-dash-line">
            {requests.map((row) => {
              const key = TONE[row.status] ? row.status : "requested";
              const comment = row.review_comment || row.rejection_comment || "";
              return (
                <li
                  key={row.id}
                  className="grid grid-cols-1 gap-x-4 gap-y-1.5 px-5 py-3 sm:grid-cols-[92px_minmax(0,1fr)_150px_150px_110px] sm:items-center"
                >
                  <span className="text-[11px] tabular-nums text-navy/55">{formatDate(row.created_date)}</span>

                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[12px] font-medium text-navy">
                      <CurrencyMark code={row.from_asset} size={13} />
                      {row.from_asset}
                      <span className="text-navy/30">→</span>
                      <CurrencyMark code={row.to_asset} size={13} />
                      {row.to_asset}
                    </p>
                    <p className="truncate text-[10.5px] text-navy/45">
                      {row.reference || "—"}
                      {row.from_account ? ` · ${row.from_account}` : ""}
                      {row.to_account ? ` → ${row.to_account}` : ""}
                    </p>
                  </div>

                  <span className="text-[12px] tabular-nums text-navy sm:text-right">
                    {`${tokenAmount(row.from_amount, cryptoDecimals(row.from_asset))} ${row.from_asset}`}
                  </span>

                  <span className="text-[12px] font-medium tabular-nums text-navy sm:text-right">
                    {`${tokenAmount(row.to_amount, cryptoDecimals(row.to_asset))} ${row.to_asset}`}
                  </span>

                  <span className="flex flex-wrap items-center sm:justify-end">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.1em]",
                        TONE[key],
                      )}
                    >
                      {t(`ex.status_${key}`)}
                    </span>
                  </span>

                  {comment ? (
                    <div className="rounded-[3px] border border-dash-line bg-navy/[0.03] px-3 py-2 sm:col-span-5">
                      <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                        {t("ex.reviewNote")}
                      </p>
                      <p className="mt-0.5 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-navy/70">
                        {comment}
                      </p>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}
