import { ArrowDownLeft, ArrowUpRight, History } from "lucide-react";
import { Card, CardHeader, EmptyState, formatDate, money } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { fiat, tokenAmount } from "@/lib/crypto-assets";
import { cryptoDecimals } from "@/lib/crypto-catalog";
import { cn } from "@/lib/utils";

const TONE = {
  requested: "border-amber-200 bg-amber-50 text-amber-700",
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  declined: "border-red-200 bg-red-50 text-red-700",
};

const COLUMNS = [
  ["ac.colDate", "text-left"],
  ["ac.colMovement", "text-left"],
  ["ac.account", "text-left"],
  ["ac.colAmount", "text-right"],
  ["ac.colValue", "text-right"],
  ["ac.statusLabel", "text-right"],
];

/** Every deposit and withdrawal the client asked for, newest first. */
export function MovementHistoryCard({ requests = [], prices = {}, currency = "USD" }) {
  const { t } = useI18n();

  const movements = requests.filter((row) => row.purpose === "withdraw" || row.purpose === "fund");

  return (
    <Card>
      <CardHeader title={t("ac.historyTitle")} subtitle={t("ac.historySubtitle")} />

      {movements.length === 0 && (
        <EmptyState icon={History} title={t("ac.historyEmpty")} body={t("ac.historyEmptyBody")} />
      )}

      {movements.length > 0 && (
        <>
          <div className="hidden grid-cols-[92px_120px_minmax(0,1fr)_136px_112px_104px] items-center gap-4 border-b border-dash-line px-5 py-2 sm:grid">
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
            {movements.map((row) => {
              const out = row.purpose === "withdraw";
              const counterparty = out ? row.destination_account : row.source_account;
              const account = out
                ? row.source_account || row.label
                : row.destination_account || row.label;
              const amount = Number(row.amount) || 0;
              return (
                <li
                  key={row.id}
                  className="grid grid-cols-1 gap-x-4 gap-y-1.5 px-5 py-3 sm:grid-cols-[92px_120px_minmax(0,1fr)_136px_112px_104px] sm:items-center"
                >
                  <span className="text-[11px] tabular-nums text-navy/55">{formatDate(row.created_date)}</span>

                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.1em]",
                      out ? "text-dash-red" : "text-emerald-700",
                    )}
                  >
                    {out ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownLeft className="h-3 w-3" />}
                    {t(out ? "ac.mv_withdraw" : "ac.mv_deposit")}
                  </span>

                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-navy">{account}</p>
                    <p className="truncate text-[10.5px] text-navy/45">
                      {row.reference || "—"}
                      {counterparty ? ` · ${out ? "→" : "←"} ${counterparty}` : ""}
                    </p>
                  </div>

                  <span className="flex items-center gap-1.5 text-[12px] tabular-nums text-navy sm:justify-end">
                    {row.asset ? <CurrencyMark code={row.asset} size={14} /> : null}
                    {row.asset
                      ? `${out ? "−" : "+"}${tokenAmount(amount, cryptoDecimals(row.asset))} ${row.asset}`
                      : money(amount, row.currency || currency)}
                  </span>

                  <span className="text-[12px] font-medium tabular-nums text-navy sm:text-right">
                    {row.asset
                      ? fiat(amount * (Number(prices[row.asset]) || 0), currency)
                      : money(amount, row.currency || currency)}
                  </span>

                  <span className="flex flex-wrap items-center sm:justify-end">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9.5px] font-medium uppercase tracking-[0.08em]",
                        TONE[row.status] || TONE.requested,
                      )}
                    >
                      {t(`ac.status_${row.status || "requested"}`)}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}