import { Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, Wallet } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, EmptyState, ErrorState, Loading, PageHeader, btn, formatDate, money } from "@/components/dash/primitives";
import { InstitutionMark } from "@/components/dash/banking/InstitutionMark";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { WithdrawalRequestsCard } from "@/components/dash/banking/WithdrawalRequestsCard";
import { WithdrawDialog } from "@/components/dash/banking/WithdrawDialog";
import { ExchangeDialog } from "@/components/dash/banking/ExchangeDialog";
import { ExchangeHistory } from "@/components/dash/exchange/ExchangeHistory";
import { ASSET_CODES, tokenAmount } from "@/lib/crypto-assets";
import { cryptoDecimals } from "@/lib/crypto-catalog";

const KIND_KEY = { exchange: "bk.kindExchange", bank: "bk.kindBank", wallet: "bk.kindWallet" };

export function TransfersView({ wallets = [], requests, exchanges = {}, accountsQuery, currency = "USD", readOnly = false }) {
  const { t } = useI18n();
  const linked = accountsQuery?.data?.items || [];
  const withdrawals = (requests?.data?.items || []).filter((row) => ["withdraw_review", "withdraw"].includes(row.purpose));
  const exchangesList = exchanges.data?.items || [];

  // Confirmed balances of the main and additional accounts; the linked accounts
  // are only a fallback for the staff preview.
  const rows = wallets.length
    ? wallets.flatMap((wallet) =>
        (wallet.accounts || []).map((account) => ({
          key: `${wallet.code}:${account.id}`,
          asset: wallet.code,
          label: account.label,
          requestId: account.id === "main" ? null : account.id,
          confirmed: Number(account.confirmed ?? account.quantity ?? 0) || 0,
          linkedRow: false,
        })),
      )
    : linked.map((account) => ({
        key: account.id,
        asset: account.asset || account.currency || "",
        label: account.institution || account.reference || "—",
        requestId: null,
        confirmed: Number(account.confirmed_balance ?? account.balance ?? 0) || 0,
        linkedRow: true,
        kind: account.kind,
        identifier: account.account_identifier,
        linkedAt: account.linked_at,
        status: account.status,
      }));

  const waitingOn = (row) =>
    withdrawals.some((item) => item.status === "pending" && item.source_account === row.label);

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("lk.navTransfers")} subtitle={t("lk.transfersBody")} />

      <Card>
        <CardHeader title={t("bk.accountsHeld")} subtitle={t("bk.holderNote")} />
        {accountsQuery?.isLoading && (
          <div className="p-5">
            <Loading rows={3} />
          </div>
        )}
        {accountsQuery?.isError && <ErrorState onRetry={() => accountsQuery.refetch()} />}
        {!rows.length && !accountsQuery?.isLoading && (
          <EmptyState icon={Wallet} title={t("bk.noAccounts")} body={t("lk.transfersBody")} />
        )}
        {rows.length > 0 && (
          <ul className="divide-y divide-dash-line">
            {rows.map((row) => {
              const isCrypto = ASSET_CODES.includes(String(row.asset || "").toUpperCase());
              const blocked = readOnly || row.confirmed <= 0 || waitingOn(row);
              return (
                <li key={row.key} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  {row.linkedRow ? (
                    <InstitutionMark name={row.label} size={26} />
                  ) : (
                    <CurrencyMark code={row.asset} size={22} />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-medium text-navy">{row.label}</p>
                    <p className="text-[10.5px] text-navy/45">
                      {row.linkedRow
                        ? [t(KIND_KEY[row.kind] || "bk.kindBank"), row.identifier, row.linkedAt && formatDate(row.linkedAt)]
                            .filter(Boolean)
                            .join(" · ")
                        : row.asset}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="flex items-center justify-end gap-1.5 font-heading text-[14px] tabular-nums text-navy">
                      <CurrencyMark code={row.asset} size={12} />
                      {row.linkedRow ? money(row.confirmed, row.asset || currency) : `${tokenAmount(row.confirmed, cryptoDecimals(row.asset))} ${row.asset}`}
                    </p>
                    <p className="text-[9.5px] uppercase tracking-[0.1em] text-navy/40">{t("bk.confirmed")}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {readOnly ? (
                      <button type="button" disabled className={btn.ghost} title={t("bk.readOnly")}>
                        <ArrowDownToLine className="h-3 w-3" aria-hidden="true" />
                        {t("bk.deposit")}
                      </button>
                    ) : (
                      <Link
                        to="/portal/messages"
                        className="inline-flex h-8 items-center gap-1 rounded-[3px] border border-dash-line px-2 text-[10.5px] font-medium text-navy/70 transition hover:border-navy/30 hover:text-navy"
                      >
                        <ArrowDownToLine className="h-3 w-3" aria-hidden="true" />
                        {t("bk.deposit")}
                      </Link>
                    )}

                    {blocked ? (
                      <button type="button" disabled className={btn.ghost}>
                        <ArrowUpFromLine className="h-3 w-3" aria-hidden="true" />
                        {t("ac.withdraw")}
                      </button>
                    ) : (
                      <WithdrawDialog
                        {...(row.requestId
                          ? {
                              request: {
                                id: row.requestId,
                                asset: row.asset,
                                amount: row.confirmed,
                                label: row.label,
                                account_status: "active",
                              },
                            }
                          : {
                              account: {
                                label: row.label,
                                asset: row.asset,
                                amount: row.confirmed,
                                status: "active",
                              },
                            })}
                        currency={currency}
                      />
                    )}

                    {isCrypto && !blocked ? (
                      <ExchangeDialog
                        asset={row.asset}
                        fromAccount={row.requestId ? row.label : "Main account"}
                        available={row.confirmed}
                      />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {requests?.isPending && <Loading rows={2} />}
      {requests?.isError && <ErrorState onRetry={() => requests.refetch()} />}
      {requests?.isSuccess && <WithdrawalRequestsCard withdrawals={withdrawals} />}

      <ExchangeHistory
        requests={exchangesList}
        isLoading={exchanges.isLoading}
        isError={exchanges.isError}
        onRetry={() => exchanges.refetch?.()}
      />

      <p className="mt-3 rounded-[3px] border border-dashed border-dash-line bg-white px-4 py-3 text-[10.5px] leading-relaxed text-navy/45">
        {t("lk.transfersNote")}
      </p>
    </div>
  );
}
