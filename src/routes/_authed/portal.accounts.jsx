import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMarketRates, getPortfolio } from "@/lib/crypto-fns";
import { listAccountRequests } from "@/lib/account-fns";
import { listBankRequests } from "@/lib/bank-fns";
import { useI18n } from "@/lib/i18n";
import { Card, ErrorState, Loading, PageHeader, formatDateTime } from "@/components/dash/primitives";
import { ClientAccountsView } from "@/components/dash/banking/ClientAccountsView";

export const Route = createFileRoute("/_authed/portal/accounts")({
  head: () => ({ meta: [{ title: "Accounts — IBID-CORP" }] }),
  component: AccountsPage,
});

function AccountsPage() {
  const { t } = useI18n();
  const fetchPortfolio = useServerFn(getPortfolio);
  const fetchRequests = useServerFn(listAccountRequests);
  const fetchBankRequests = useServerFn(listBankRequests);
  const fetchRates = useServerFn(getMarketRates);

  const portfolio = useQuery({
    queryKey: ["accounts", "portfolio"],
    queryFn: () => fetchPortfolio({ data: {} }),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
  const requests = useQuery({ queryKey: ["account-requests"], queryFn: () => fetchRequests({ data: {} }) });
  const bankRequests = useQuery({ queryKey: ["bank-requests"], queryFn: () => fetchBankRequests({ data: {} }) });

  const [refreshing, setRefreshing] = useState(false);

  const refreshPrices = async () => {
    setRefreshing(true);
    try {
      await fetchRates({ data: { force: true } });
      await portfolio.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const updatedAt = portfolio.data?.rates?.fetchedAt ? formatDateTime(portfolio.data.rates.fetchedAt) : "";

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("ac.title")} subtitle={t("ac.subtitle")} />

      {portfolio.isLoading ? (
        <Card className="p-5">
          <Loading rows={4} />
        </Card>
      ) : portfolio.isError ? (
        <Card>
          <ErrorState onRetry={() => portfolio.refetch()} />
        </Card>
      ) : (
        <ClientAccountsView
          currency={portfolio.data?.currency || "USD"}
          records={portfolio.data.records}
          balances={portfolio.data.balances}
          mainAccountStatus={portfolio.data.mainAccountStatus}
          clientEmail={portfolio.data.email}
          requests={requests.data?.items || []}
          requestsLoading={requests.isLoading}
          requestsError={requests.isError}
          onRetryRequests={() => requests.refetch()}
          bankRequests={bankRequests.data?.items || []}
          bankRequestsLoading={bankRequests.isLoading}
          bankRequestsError={bankRequests.isError}
          onRetryBankRequests={() => bankRequests.refetch()}
          updatedAt={updatedAt}
          onRefresh={refreshPrices}
          refreshing={refreshing}
        />
      )}
    </div>
  );
}