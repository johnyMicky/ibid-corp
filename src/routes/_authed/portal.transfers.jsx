import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDownToLine, ArrowUpFromLine, Wallet } from "lucide-react";
import { listAccountRequests, requestWithdrawalReview } from "@/lib/account-fns";
import { listLinkedAccounts } from "@/lib/link-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, EmptyState, ErrorState, Loading, PageHeader, StatusBadge, btn, formatDate, money } from "@/components/dash/primitives";
import { InstitutionMark } from "@/components/dash/banking/InstitutionMark";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";

export const Route = createFileRoute("/_authed/portal/transfers")({
  head: () => ({ meta: [{ title: "Withdraw / Deposit — IBID-CORP" }] }),
  component: TransfersPage,
});

const KIND_KEY = { exchange: "bk.kindExchange", bank: "bk.kindBank", wallet: "bk.kindWallet" };

function TransfersPage() {
  const { t } = useI18n();
  const fetchAccounts = useServerFn(listLinkedAccounts);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["linked-accounts", "transfers"],
    queryFn: () => fetchAccounts({ data: {} }),
  });

  const queryClient = useQueryClient();
  const listRequests = useServerFn(listAccountRequests);
  const submitRequest = useServerFn(requestWithdrawalReview);
  const requests = useQuery({ queryKey: ["account-requests"], queryFn: () => listRequests({ data: {} }) });
  const submission = useMutation({
    mutationFn: (accountId) => submitRequest({ data: { accountId } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["account-requests"] }),
  });
  const withdrawals = (requests.data?.items || []).filter((row) => ["withdraw_review", "withdraw"].includes(row.purpose));
  const accounts = data?.items || [];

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
                      {money(account.confirmed_balance ?? account.balance ?? 0, currency || "GBP")}
                    </p>
                    <p className="text-[9.5px] uppercase tracking-[0.1em] text-navy/40">{t("bk.confirmed")}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge namespace="acct" value={account.status === "linked" ? "active" : "planned"} />
                    <Link
                      to="/portal/messages"
                      className="inline-flex h-8 items-center gap-1 rounded-[3px] border border-dash-line px-2 text-[10.5px] font-medium text-navy/70 transition hover:border-navy/30 hover:text-navy"
                    >
                      <ArrowDownToLine className="h-3 w-3" aria-hidden="true" />
                      {t("bk.deposit")}
                    </Link>
                    <button type="button" className={btn.ghost}
                      disabled={account.status !== "linked" || submission.isPending || requests.isPending ||
                        withdrawals.some((row) => row.source_account_id === account.id && row.status === "pending")}
                      onClick={() => submission.mutate(account.id)}>
                      <ArrowUpFromLine className="h-3 w-3" aria-hidden="true" />
                      {t("lk.requestWithdrawalReview")}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="mt-4">
        <CardHeader title={t("lk.withdrawalRequests")} subtitle={t("lk.withdrawalReviewNote")} />
        {submission.isError && <p role="alert" className="px-5 py-3 text-sm text-dash-red">{submission.error.message}</p>}
        {requests.isPending && <Loading rows={2} />}
        {requests.isError && <ErrorState onRetry={() => requests.refetch()} />}
        {requests.isSuccess && !withdrawals.length && <p className="px-5 py-3 text-sm">{t("lk.noWithdrawalRequests")}</p>}
        <ul className="divide-y divide-dash-line">
          {withdrawals.map((row) => (
            <li key={row.id} className="px-5 py-3 text-sm">
              <div className="flex justify-between gap-3">
                <span>{row.label} · {row.reference}</span>
                <strong>{row.status === "declined" ? t("lk.withdrawalRejected") :
                  ["pending", "requested"].includes(row.status) ? t("lk.withdrawalPending") : row.status}</strong>
              </div>
              {row.rejection_comment && <p className="mt-1 whitespace-pre-wrap break-words">{row.rejection_comment}</p>}
            </li>
          ))}
        </ul>
      </Card>

      <p className="mt-3 rounded-[3px] border border-dashed border-dash-line bg-white px-4 py-3 text-[10.5px] leading-relaxed text-navy/45">
        {t("lk.transfersNote")}
      </p>
    </div>
  );
}