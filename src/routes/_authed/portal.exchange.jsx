import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMarketRates, getPortfolio, listCryptoRecords } from "@/lib/crypto-fns";
import { listAccountRequests } from "@/lib/account-fns";
import { listExchangeRequests } from "@/lib/exchange-fns";
import { useI18n } from "@/lib/i18n";
import { Card, ErrorState, Loading, PageHeader } from "@/components/dash/primitives";
import { ExchangeCard } from "@/components/dash/exchange/ExchangeCard";
import { ExchangeHistory } from "@/components/dash/exchange/ExchangeHistory";
import { buildExchangeWallets } from "@/lib/exchange-wallets";
import { ASSET_CODES, priceIn } from "@/lib/crypto-assets";

export const Route = createFileRoute("/_authed/portal/exchange")({
  head: () => ({ meta: [{ title: "Exchange — IBID-CORP" }] }),
  component: ExchangePage,
});

function ExchangePage() {
  const { t } = useI18n();
  const fetchPortfolio = useServerFn(getPortfolio);
  const fetchRates = useServerFn(getMarketRates);
  const fetchRecords = useServerFn(listCryptoRecords);
  const fetchRequests = useServerFn(listAccountRequests);
  const fetchExchanges = useServerFn(listExchangeRequests);

  const portfolio = useQuery({ queryKey: ["exchange", "portfolio"], queryFn: () => fetchPortfolio({ data: {} }) });
  const rates = useQuery({ queryKey: ["market-rates"], queryFn: () => fetchRates({ data: {} }) });
  const records = useQuery({ queryKey: ["accounts", "records"], queryFn: () => fetchRecords({ data: {} }) });
  const requests = useQuery({ queryKey: ["account-requests"], queryFn: () => fetchRequests({ data: {} }) });
  const exchanges = useQuery({ queryKey: ["exchange-requests"], queryFn: () => fetchExchanges({ data: {} }) });

  const currency = portfolio.data?.currency || "USD";

  const prices = useMemo(() => {
    const quotes = rates.data?.assets || [];
    return Object.fromEntries(
      ASSET_CODES.map((code) => [code, priceIn(quotes.find((quote) => quote.code === code), currency)]),
    );
  }, [rates.data, currency]);

  // Every wallet holding a balance: the main account (after the splits taken from
  // it) plus each additional account the desk has opened.
  const wallets = useMemo(
    () => buildExchangeWallets(records.data || [], requests.data?.items || [], currency, t("ex.mainAccount")),
    [records.data, requests.data, currency, t],
  );

  const loading = portfolio.isLoading || rates.isLoading || records.isLoading || requests.isLoading;

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("ex.title")} subtitle={t("ex.subtitle")} />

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
          <ExchangeCard
            wallets={wallets}
            prices={prices}
            currency={currency}
            onSubmitted={() => exchanges.refetch()}
          />
          <ExchangeHistory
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