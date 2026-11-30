import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getClientPreview } from "@/lib/preview-fns";
import { listAccountRequests } from "@/lib/account-fns";
import { listExchangeRequests } from "@/lib/exchange-fns";
import { getMarketRates } from "@/lib/crypto-fns";
import { useI18n } from "@/lib/i18n";
import { Card, ErrorState, Loading, PageHeader } from "@/components/dash/primitives";
import { ClientPreviewShell } from "@/components/dash/ClientPreviewShell";
import { ExchangeCard } from "@/components/dash/exchange/ExchangeCard";
import { ExchangeHistory } from "@/components/dash/exchange/ExchangeHistory";
import { buildExchangeWallets } from "@/lib/exchange-wallets";
import { ASSET_CODES, priceIn } from "@/lib/crypto-assets";

export const Route = createFileRoute("/_authed/client-preview_/exchange")({
  head: () => ({ meta: [{ title: "Client exchange preview — IBID-CORP" }] }),
  component: PreviewExchangePage,
});

/** The client's exchange page as the client sees it, opened from the staff preview. */
function PreviewExchangePage() {
  const { t } = useI18n();
  const load = useServerFn(getClientPreview);
  const fetchRequests = useServerFn(listAccountRequests);
  const fetchExchanges = useServerFn(listExchangeRequests);
  const fetchRates = useServerFn(getMarketRates);

  const preview = useQuery({ queryKey: ["client-preview"], queryFn: () => load({ data: {} }) });
  const rates = useQuery({ queryKey: ["market-rates"], queryFn: () => fetchRates({ data: {} }) });

  const profile = preview.data?.profile;
  const email = profile?.user_email || "";
  const currency = profile?.preferred_currency || "USD";

  const requests = useQuery({
    queryKey: ["account-requests", email],
    queryFn: () => fetchRequests({ data: { clientEmail: email } }),
    enabled: Boolean(email),
  });
  const exchanges = useQuery({
    queryKey: ["exchange-requests", email],
    queryFn: () => fetchExchanges({ data: { clientEmail: email } }),
    enabled: Boolean(email),
  });

  const prices = useMemo(() => {
    const quotes = rates.data?.assets || [];
    return Object.fromEntries(
      ASSET_CODES.map((code) => [code, priceIn(quotes.find((quote) => quote.code === code), currency)]),
    );
  }, [rates.data, currency]);

  const wallets = useMemo(
    () =>
      buildExchangeWallets(
        preview.data?.crypto || [],
        requests.data?.items || [],
        currency,
        t("ex.mainAccount"),
      ),
    [preview.data, requests.data, currency, t],
  );

  if (preview.isLoading) {
    return (
      <ClientPreviewShell>
        <Loading rows={4} />
      </ClientPreviewShell>
    );
  }

  if (preview.isError) {
    return (
      <ClientPreviewShell>
        <Card>
          <ErrorState onRetry={() => preview.refetch()} />
        </Card>
      </ClientPreviewShell>
    );
  }

  return (
    <ClientPreviewShell profile={profile}>
      <div>
        <PageHeader eyebrow={t("dash.clientArea")} title={t("ex.title")} subtitle={t("ex.subtitle")} />
        <div className="space-y-4">
          <ExchangeCard
            readOnly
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
      </div>
    </ClientPreviewShell>
  );
}