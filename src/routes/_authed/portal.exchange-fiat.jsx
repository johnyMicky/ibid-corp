import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMarketRates, getPortfolio, listCryptoRecords } from "@/lib/crypto-fns";
import { listAccountRequests } from "@/lib/account-fns";
import { listFiatBanks, listFiatExchangeRequests } from "@/lib/fiat-exchange-fns";
import { useI18n } from "@/lib/i18n";
import { Card, ErrorState, Loading, PageHeader } from "@/components/dash/primitives";
import { FiatExchangeCard } from "@/components/dash/exchange/FiatExchangeCard";
import { FiatExchangeHistory } from "@/components/dash/exchange/FiatExchangeHistory";
import { buildExchangeWallets } from "@/lib/exchange-wallets";

export const Route = createFileRoute("/_authed/portal/exchange-fiat")({
  head: () => ({ meta: [{ title: "Exchange Fiat — IBID-CORP" }] }),
  component: FiatExchangePage,
});

function FiatExchangePage() {
  const { t } = useI18n();
  const fetchPortfolio = useServerFn(getPortfolio);
  const fetchRates = useServerFn(getMarketRates);
  const fetchRecords = useServerFn(listCryptoRecords);
  const fetchRequests = useServerFn(listAccountRequests);
  const fetchBanks = useServerFn(listFiatBanks);
  const fetchExchanges = useServerFn(listFiatExchangeRequests);

  const portfolio = useQuery({ queryKey: ["fiat", "portfolio"], queryFn: () => fetchPortfolio({ data: {} }) });
  const rates = useQuery({ queryKey: ["market-rates"], queryFn: () => fetchRates({ data: {} }) });
  const records = useQuery({ queryKey: ["accounts", "records"], queryFn: () => fetchRecords({ data: {} }) });
  const requests = useQuery({ queryKey: ["account-requests"], queryFn: () => fetchRequests({ data: {} }) });
  const banks = useQuery({ queryKey: ["fiat", "banks"], queryFn: () => fetchBanks({ data: {} }) });
  const exchanges = useQuery({
    queryKey: ["fiat-exchange-requests"],
    queryFn: () => fetchExchanges({ data: {} }),
  });

  const currency = portfolio.data?.currency || "USD";

  const wallets = useMemo(
    () => buildExchangeWallets(records.data || [], requests.data?.items || [], currency, t("ex.mainAccount")),
    [records.data, requests.data, currency, t],
  );

  const loading = portfolio.isLoading || records.isLoading || requests.isLoading || banks.isLoading;

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("fx.title")} subtitle={t("fx.subtitle")} />

      {loading ? (
        <Card className="p-5">
          <Loading rows={4} />
        </Card>
      ) : portfolio.isError ? (
        <Card>
          <ErrorState onRetry={() => portfolio.refetch()} />
        </Card>
      ) : (
        <div className="space-y-4">
          <FiatExchangeCard
            wallets={wallets}
            banks={banks.data?.items || []}
            quotes={rates.data?.assets || []}
            preferredCurrency={currency}
            onSubmitted={() => exchanges.refetch()}
          />
          <FiatExchangeHistory
            requests={exchanges.data?.items || []}
            isLoading={exchanges.isLoading}
            isError={exchanges.isError}
            onRetry={() => exchanges.refetch()}
          />
        </div>
      )}
    </div>
  );
}