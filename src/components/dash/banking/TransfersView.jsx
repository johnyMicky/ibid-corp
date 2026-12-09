import { Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, Wallet } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, EmptyState, ErrorState, Loading, PageHeader, StatusBadge, btn, formatDate, money } from "@/components/dash/primitives";
import { InstitutionMark } from "@/components/dash/banking/InstitutionMark";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { WithdrawalRequestsCard } from "@/components/dash/banking/WithdrawalRequestsCard";
import { WithdrawDialog } from "@/components/dash/banking/WithdrawDialog";
import { ExchangeDialog } from "@/components/dash/banking/ExchangeDialog";
import { ExchangeHistory } from "@/components/dash/exchange/ExchangeHistory";
import { ASSET_CODES } from "@/lib/crypto-assets";

const KIND_KEY = { exchange: "bk.kindExchange", bank: "bk.kindBank", wallet: "bk.kindWallet" };

export function TransfersView({ accountsQuery, requests, exchanges = {}, submission = {}, readOnly = false }) {
  const { t } = useI18n();
  const { data, isLoading, isError, refetch } = accountsQuery;
  const accounts = data?.items || [];
  const withdrawals = (requests.data?.items || []).filter((row) => ["withdraw_review", "withdraw"].includes(row.purpose));
  const exchangesList = exchanges.data?.items || [];

  const waitingOn = (account) =>
    withdrawals.some(
      (row) => row.status === "pending" && (row.source_account === account.institution || row.source_account_id === account.id),
    );

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("lk.navTransfers")} subtitle={t("lk.transfersBody")} />

      <Card>
        <CardHeader title={t("bk.accountsHeld")} subtitle={t("bk.holderNote")} />
        {isLoading && (
          <div className="p-5">
            <Loading rows={3} />
          </div>
        )}
        {isError && <ErrorState onRetry={() => refetch()} />}
        {!isLoading && !isError && accounts.length === 0 && (
          <EmptyState icon={Wallet} title={t("bk.noAccounts")} body={t("lk.transfersBody")} />
        )}
        {accounts.length > 0 && (
          <ul className="divide-y divide-dash-line">
            {accounts.map((account) => {
              const currency = account.currency || account.asset || "";
              const confirmed = Number(account.confirmed_balance ?? account.balance ?? 0) || 0;
              const isCrypto = ASSET_CODES.includes(String(account.asset || "").toUpperCase());
              const blocked = readOnly || account.status !== "linked" || waitingOn(account);
              return (
                <li key={account.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <InstitutionMark name={account.institution} size={26} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-medium text-navy">{account.institution}</p>
                    <p className="text-[10.5px] text-navy/45">
                      {t(KIND_KEY[account.kind] || "bk.kindBank")}
                      {account.account_identifier ? ` · ${account.account_identifier}` : ""}
                      {account.linked_at ? ` · ${formatDate(account.linked_at)}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="flex items-center justify-end gap-1.5 font-heading text-[14px] tabular-nums text-navy">
                      <CurrencyMark code={currency} size={12} />
                      {money(confirmed, currency || "GBP")}
                    </p>
                    <p className="text-[9.5px] uppercase tracking-[0.1em] text-navy/40">{t("bk.confirmed")}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge namespace="acct" value={account.status === "linked" ? "active" : "planned"} />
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

                    {confirmed > 0 && !blocked ? (
                      <WithdrawDialog
                        account={{
                          label: account.institution || account.reference || "Main account",
                          asset: account.asset,
                          amount: confirmed,
                          status: "active",
                        }}
                        currency={account.currency || "USD"}
                      />
                    ) : (
                      <button type="button" disabled className={btn.ghost}>
                        <ArrowUpFromLine className="h-3 w-3" aria-hidden="true" />
                        {t("ac.withdraw")}
                      </button>
                    )}

                    {isCrypto && confirmed > 0 && !blocked ? (
                      <ExchangeDialog account={account} />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {requests.isPending && <Loading rows={2} />}
      {requests.isError && <ErrorState onRetry={() => requests.refetch()} />}
      {requests.isSuccess && <WithdrawalRequestsCard withdrawals={withdrawals} />}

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
