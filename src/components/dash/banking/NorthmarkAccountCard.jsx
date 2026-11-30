import { RefreshCw } from "lucide-react";
import { Card } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { fiat, tokenAmount } from "@/lib/crypto-assets";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { CoinBalanceStrip } from "@/components/dash/banking/CoinBalanceStrip";
import { AccountStatusBadge } from "@/components/dash/banking/AccountStatusBadge";
import { DepositDialog } from "@/components/dash/banking/DepositDialog";
import { WithdrawDialog } from "@/components/dash/banking/WithdrawDialog";
import { cn } from "@/lib/utils";

/**
 * The client's main IBID-CORP account: one live total, the confirmed and
 * unconfirmed split, and every asset with its value at the current quote.
 */
export function NorthmarkAccountCard({
  currency,
  rows = [],
  recordTotals = { lost: 0, confirmed: 0, unconfirmed: 0 },
  coinGroups = [],
  fiatGroups = [],
  updatedAt,
  onRefresh,
  refreshing,
  status = "suspended",
  prices = {},
  clientEmail,
  readOnly = false,
}) {
  const { t } = useI18n();
  // Each cryptocurrency's own record totals, for the account row of that coin.
  const EMPTY_GROUP = { lost: 0, confirmed: 0, unconfirmed: 0 };
  function groupOf(code) {
    return (
      coinGroups.find((group) => group.code === code) || { code, coin: EMPTY_GROUP, fiat: EMPTY_GROUP, count: 0 }
    );
  }
  // A coin appears once it is held or once a record was filed in it.
  const assets = rows.filter((row) => row.quantity > 0 || groupOf(row.code).fiat.count > 0);

  return (
    <Card className="overflow-hidden">
      <div className="h-[2px] bg-dash-red" aria-hidden="true" />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dash-line px-5 py-3.5">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-dash-red">{t("ac.ibid")}</p>
          <h2 className="mt-1 text-[13px] font-semibold text-navy">{t("ac.mainBalance")}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-emerald-200 bg-emerald-50 px-2 py-[3px] text-[9px] font-semibold uppercase tracking-[0.1em] text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
            {t("ac.live")}
          </span>
          <AccountStatusBadge status={status} />
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-dash-line px-2.5 text-[10.5px] font-medium text-navy/65 transition hover:border-navy/30 hover:text-navy disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3 w-3", refreshing && "animate-spin")} aria-hidden="true" />
            {t("ac.refresh")}
          </button>
        </div>
      </div>

      {/* The balance is what the desk recorded on the client's file, counted per
          cryptocurrency: every case and record filed in a coin adds up to it. */}
      {coinGroups.length ? (
        <CoinBalanceStrip groups={coinGroups} totals={recordTotals} currency={currency} updatedAt={updatedAt} />
      ) : (
        <div className="grid gap-px bg-dash-line sm:grid-cols-3">
          <div className="bg-white px-5 py-4">
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">
              {t("ac.confirmedBalance")}
            </p>
            <p className="mt-2 font-heading text-[26px] leading-none tabular-nums text-emerald-700">
              {fiat(recordTotals.confirmed, currency)}
            </p>
            {updatedAt && <p className="mt-2 text-[10px] text-navy/40">{t("ac.prices", { time: updatedAt })}</p>}
          </div>
          <div className="bg-white px-5 py-4">
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">
              {t("ac.sourceOfFunds")}
            </p>
            <p className="mt-2 font-heading text-[22px] leading-none tabular-nums text-navy">
              {fiat(recordTotals.lost, currency)}
            </p>
          </div>
          <div className="bg-white px-5 py-4">
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">
              {t("ac.unconfirmed")}
            </p>
            <p className="mt-2 font-heading text-[22px] leading-none tabular-nums text-amber-700">
              {fiat(recordTotals.unconfirmed, currency)}
            </p>
          </div>
        </div>
      )}

      <div className="border-t border-dash-line">
        {assets.length === 0 ? (
          <p className="px-5 py-4 text-[11.5px] text-navy/45">{t("ac.none")}</p>
        ) : (
          <ul className="divide-y divide-dash-line">
            {assets.map((row) => (
              <li
                key={row.code}
                className="grid grid-cols-2 gap-x-4 gap-y-2 px-5 py-2.5 sm:grid-cols-[minmax(0,1fr)_96px_104px_104px_96px_100px_164px] sm:items-center"
              >
                <span className="col-span-2 flex min-w-0 items-center gap-2.5 sm:col-span-1">
                  <CurrencyMark code={row.code} size={18} />
                  <span className="min-w-0">
                    <span className="block truncate text-[11.5px] font-medium text-navy">{row.name || row.code}</span>
                    <span className="block text-[10px] tabular-nums text-navy/45">
                      {tokenAmount(groupOf(row.code).coin.confirmed, row.decimals)} {row.code}
                    </span>
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-[8.5px] font-semibold uppercase tracking-[0.1em] text-navy/40">
                    {t("ac.sourceOfFunds")}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] tabular-nums text-navy/60">
                    {tokenAmount(groupOf(row.code).coin.lost, row.decimals)} {row.code}
                  </span>
                  <span className="block text-[11px] font-medium tabular-nums text-navy">
                    {fiat(groupOf(row.code).fiat.lost, currency)}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-[8.5px] font-semibold uppercase tracking-[0.1em] text-navy/40">
                    {t("ac.confirmed")}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] tabular-nums text-navy/60">
                    {tokenAmount(groupOf(row.code).coin.confirmed, row.decimals)} {row.code}
                  </span>
                  <span className="block text-[11px] font-medium tabular-nums text-emerald-700">
                    {fiat(groupOf(row.code).fiat.confirmed, currency)}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-[8.5px] font-semibold uppercase tracking-[0.1em] text-navy/40">
                    {t("ac.unconfirmed")}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] tabular-nums text-navy/60">
                    {tokenAmount(groupOf(row.code).coin.unconfirmed, row.decimals)} {row.code}
                  </span>
                  <span className="block text-[11px] font-medium tabular-nums text-amber-700">
                    {fiat(groupOf(row.code).fiat.unconfirmed, currency)}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-[8.5px] font-semibold uppercase tracking-[0.1em] text-navy/40">
                    {t("ac.confirmedBalance")}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] tabular-nums text-navy/45">&nbsp;</span>
                  <span className="block text-[12px] font-semibold tabular-nums text-navy">
                    {fiat(groupOf(row.code).fiat.confirmed, currency)}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-[8.5px] font-semibold uppercase tracking-[0.1em] text-navy/40">
                    {t("ac.statusLabel")}
                  </span>
                  <span className="mt-1 flex justify-end">
                    <AccountStatusBadge status={row.status || status} />
                  </span>
                </span>
                <span className="col-span-2 flex items-center gap-1.5 sm:col-span-1 sm:justify-end">
                  <DepositDialog
                    account={{ label: `${t("ac.mainAccount")} · ${row.code}`, asset: row.code }}
                    accountStatus={row.status || status}
                    prices={prices}
                    currency={currency}
                    clientEmail={clientEmail}
                    readOnly={readOnly}
                  />
                  <WithdrawDialog
                    account={{
                      label: `${t("ac.mainAccount")} · ${row.code}`,
                      asset: row.code,
                      amount: row.quantity,
                      status: row.status || status,
                    }}
                    prices={prices}
                    currency={currency}
                    clientEmail={clientEmail}
                    readOnly={readOnly}
                  />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {fiatGroups.length > 0 && (
        <div className="border-t border-dash-line px-5 py-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">{t("ac.fiat")}</p>
          <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1.5">
            {fiatGroups.map((group) => (
              <li key={group.currency} className="flex items-center gap-1.5 text-[11px]">
                <CurrencyMark code={group.currency} size={12} />
                <span className="tabular-nums text-navy">{fiat(group.confirmed, group.currency)}</span>
                {group.unconfirmed > 0 && (
                  <span className="text-[10px] tabular-nums text-navy/40">+{fiat(group.unconfirmed, group.currency)}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}