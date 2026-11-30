import { useI18n } from "@/lib/i18n";
import { cryptoBalances, splitAllocations, unitPrices } from "@/lib/banking";
import { NorthmarkAccountCard } from "@/components/dash/banking/NorthmarkAccountCard";
import { AccountRequestsCard } from "@/components/dash/banking/AccountRequestsCard";
import { RequestAccountDialog } from "@/components/dash/banking/RequestAccountDialog";
import { BankRequestsCard } from "@/components/dash/banking/BankRequestsCard";
import { MovementHistoryCard } from "@/components/dash/banking/MovementHistoryCard";

/**
 * The client's IBID-CORP accounts only: the main account with every asset at its
 * live value and the confirmed split, then any additional account the client
 * asked for. Third-party exchanges, banks and wallets stay on their own pages.
 */
export function ClientAccountsView({
  currency = "USD",
  records = [],
  requests = [],
  clientEmail,
  requestsLoading,
  requestsError,
  onRetryRequests,
  bankRequests = [],
  bankRequestsLoading,
  bankRequestsError,
  onRetryBankRequests,
  updatedAt,
  onRefresh,
  refreshing,
  readOnly = false,
}) {
  const { t } = useI18n();

  const held = cryptoBalances(records, [], currency);
  const prices = unitPrices(held);
  const allocated = splitAllocations(requests);

  // A split takes part of the wallet into its own account: the rest of the
  // balance, and the value that goes with it, stays on the main account.
  const rows = held.map((row) => {
    const taken = allocated[row.code] || 0;
    if (!(taken > 0) || !(row.quantity > 0)) return row;
    const share = Math.max(0, row.quantity - taken) / row.quantity;
    return {
      ...row,
      quantity: row.quantity * share,
      confirmedQuantity: row.confirmedQuantity * share,
      unconfirmedQuantity: row.unconfirmedQuantity * share,
      confirmed: row.confirmed * share,
      unconfirmed: row.unconfirmed * share,
    };
  });

  const totals = rows.reduce(
    (sum, row) => ({
      total: sum.total + row.confirmed + row.unconfirmed,
      confirmed: sum.confirmed + row.confirmed,
      unconfirmed: sum.unconfirmed + row.unconfirmed,
    }),
    { total: 0, confirmed: 0, unconfirmed: 0 },
  );

  return (
    <div className="space-y-4">
      <NorthmarkAccountCard
        currency={currency}
        rows={rows}
        totals={totals}
        updatedAt={updatedAt}
        onRefresh={onRefresh}
        refreshing={refreshing}
        status="suspended"
        prices={prices}
        clientEmail={clientEmail}
        readOnly={readOnly}
      />

      <AccountRequestsCard
        requests={requests}
        prices={prices}
        currency={currency}
        clientEmail={clientEmail}
        readOnly={readOnly}
        isLoading={requestsLoading}
        isError={requestsError}
        onRetry={onRetryRequests}
        action={<RequestAccountDialog records={records} requests={requests} readOnly={readOnly} />}
      />

      <BankRequestsCard
        requests={bankRequests}
        isLoading={bankRequestsLoading}
        isError={bankRequestsError}
        onRetry={onRetryBankRequests}
        readOnly={readOnly}
      />

      <MovementHistoryCard requests={requests} prices={prices} currency={currency} />

      <p className="rounded-[3px] border border-dashed border-dash-line bg-white px-4 py-3 text-[10.5px] leading-relaxed text-navy/45">
        {t("ac.note")}
      </p>
    </div>
  );
}