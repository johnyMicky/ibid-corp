import { Wallet } from "lucide-react";
import { Card, CardHeader, EmptyState, ErrorState, Loading, formatDate, money } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { WithdrawDialog } from "@/components/dash/banking/WithdrawDialog";
import { DepositDialog } from "@/components/dash/banking/DepositDialog";
import { AccountStatusBadge } from "@/components/dash/banking/AccountStatusBadge";
import { fiat, tokenAmount } from "@/lib/crypto-assets";
import { cryptoDecimals } from "@/lib/crypto-catalog";
import { cn } from "@/lib/utils";

const TONE = {
  requested: "border-amber-200 bg-amber-50 text-amber-700",
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  declined: "border-red-200 bg-red-50 text-red-700",
};

const PURPOSE = {
  split: "ac.purpose_split",
  deposit: "ac.purpose_deposit",
  withdraw: "ac.purpose_withdraw",
  fund: "ac.purpose_fund",
};

/** The additional accounts the client has asked for, and the button to ask for another. */
export function AccountRequestsCard({
  requests = [],
  prices = {},
  currency = "USD",
  clientEmail,
  readOnly = false,
  isLoading,
  isError,
  onRetry,
  action,
}) {
  const { t } = useI18n();

  return (
    <Card>
      <CardHeader title={t("ac.requestTitle")} subtitle={t("ac.requestSubtitle")} action={action} />

      {isLoading && (
        <div className="p-5">
          <Loading rows={2} />
        </div>
      )}
      {isError && <ErrorState onRetry={onRetry} />}
      {!isLoading && !isError && requests.length === 0 && (
        <EmptyState icon={Wallet} title={t("ac.noAccounts")} body={t("ac.noAccountsBody")} />
      )}

      {requests.length > 0 && (
        <>
          <div className="hidden grid-cols-[minmax(0,1fr)_84px_132px_104px_150px_164px] items-center gap-4 border-b border-dash-line px-5 py-2 sm:grid">
            {[
              ["ac.account", "text-left"],
              ["ac.stepPurpose", "text-left"],
              ["ac.amount", "text-right"],
              ["ac.value", "text-right"],
              ["ac.statusLabel", "text-right"],
              ["", "text-right"],
            ].map(([key, align]) => (
              <span
                key={key}
                className={cn("text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40", align)}
              >
                {t(key)}
              </span>
            ))}
          </div>
          <ul className="divide-y divide-dash-line">
            {requests.map((row) => {
              // Only an account the desk has opened can take a deposit or a withdrawal.
              const accountStatus = row.status === "active" ? row.account_status || "active" : "suspended";
              return (
              <li
                key={row.id}
                className="grid grid-cols-1 gap-x-4 gap-y-1.5 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_84px_132px_104px_150px_164px] sm:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-navy">{row.label}</p>
                  <p className="truncate text-[10.5px] text-navy/45">
                    {row.reference || "—"}
                    {row.source_account ? ` · ${row.source_account}` : ""}
                    {row.destination_account ? ` · → ${row.destination_account}` : ""}
                    {row.created_date ? ` · ${formatDate(row.created_date)}` : ""}
                  </p>
                </div>

                <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-navy/45">
                  {t(PURPOSE[row.purpose] || "ac.purpose_split")}
                </span>

                <span className="flex items-center gap-1.5 text-[12px] tabular-nums text-navy sm:justify-end">
                  {row.asset ? <CurrencyMark code={row.asset} size={14} /> : null}
                  {row.asset
                    ? row.amount
                      ? `${tokenAmount(row.amount, cryptoDecimals(row.asset))} ${row.asset}`
                      : row.asset
                    : row.amount
                      ? money(row.amount, row.currency || currency)
                      : "—"}
                </span>

                <span className="text-[12px] font-medium tabular-nums text-navy sm:text-right">
                  {row.amount
                    ? row.asset
                      ? fiat((Number(row.amount) || 0) * (Number(prices[row.asset]) || 0), currency)
                      : money(row.amount, row.currency || currency)
                    : "—"}
                </span>

                <span className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                  {row.status === "active" ? (
                    <AccountStatusBadge status={accountStatus} />
                  ) : (
                    <span
                      className={cn(
                        "inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9.5px] font-medium uppercase tracking-[0.08em]",
                        TONE[row.status] || TONE.requested,
                      )}
                    >
                      {t(`ac.status_${row.status || "requested"}`)}
                    </span>
                  )}
                </span>

                <span className="flex items-center gap-1.5 sm:justify-end">
                  {row.purpose !== "withdraw" ? (
                    <DepositDialog
                      account={{ label: row.label, asset: row.asset }}
                      accountStatus={accountStatus}
                      prices={prices}
                      currency={currency}
                      clientEmail={clientEmail}
                      readOnly={readOnly}
                    />
                  ) : null}
                  {row.purpose !== "withdraw" && Number(row.amount) > 0 ? (
                    <WithdrawDialog
                      request={row}
                      prices={prices}
                      currency={currency}
                      clientEmail={clientEmail}
                      readOnly={readOnly}
                    />
                  ) : null}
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