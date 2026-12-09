import { Card, CardHeader, formatDate } from "@/components/dash/primitives";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { tokenAmount } from "@/lib/crypto-assets";
import { cryptoDecimals } from "@/lib/crypto-catalog";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const TONE = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  requested: "border-amber-200 bg-amber-50 text-amber-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  declined: "border-red-200 bg-red-50 text-red-700",
};

export function WithdrawalRequestsCard({ withdrawals = [] }) {
  const { t } = useI18n();

  return (
    <Card className="mt-4">
      <CardHeader title={t("wr.title")} subtitle={t("wr.subtitle")} />
      {!withdrawals.length && <p className="px-5 py-3 text-sm">{t("wr.empty")}</p>}
      <ul className="divide-y divide-dash-line">
        {withdrawals.map((row) => {
          const key = TONE[row.status] ? row.status : "pending";
          const comment = row.review_comment || row.rejection_comment || "";
          return (
            <li key={row.id} className="px-5 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  {row.asset ? <CurrencyMark code={row.asset} size={13} /> : null}
                  <span className="truncate font-medium text-navy">
                    {row.label}
                    {row.reference ? ` · ${row.reference}` : ""}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {row.amount ? (
                    <span className="text-[11.5px] tabular-nums text-navy/60">
                      {tokenAmount(row.amount, cryptoDecimals(row.asset))} {row.asset}
                    </span>
                  ) : null}
                  <span
                    className={cn(
                      "inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.1em]",
                      TONE[key],
                    )}
                  >
                    {t(`wr.${key}`)}
                  </span>
                </span>
              </div>

              {row.created_date ? (
                <p className="mt-1 text-[10px] text-navy/40">{formatDate(row.created_date)}</p>
              ) : null}

              {comment ? (
                <div className="mt-2 rounded-[3px] border border-dash-line bg-navy/[0.03] px-3 py-2">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                    {t("wr.comment")}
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
    </Card>
  );
}
