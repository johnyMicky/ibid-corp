import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getClientPreview } from "@/lib/preview-fns";
import { listAccountRequests } from "@/lib/account-fns";
import { listFiatBanks, listFiatExchangeRequests } from "@/lib/fiat-exchange-fns";
import { getMarketRates } from "@/lib/crypto-fns";
import { useI18n } from "@/lib/i18n";
import { Card, ErrorState, Loading, PageHeader } from "@/components/dash/primitives";
import { ClientPreviewShell } from "@/components/dash/ClientPreviewShell";
import { FiatExchangeCard } from "@/components/dash/exchange/FiatExchangeCard";
import { FiatExchangeHistory } from "@/components/dash/exchange/FiatExchangeHistory";
import { buildExchangeWallets } from "@/lib/exchange-wallets";

export const Route = createFileRoute("/_authed/client-preview_/exchange-fiat")({
  head: () => ({ meta: [{ title: "Client fiat exchange preview — IBID-CORP" }] }),
  component: PreviewFiatExchangePage,
});

/** The client's fiat exchange page as the client sees it, opened from the staff preview. */
function PreviewFiatExchangePage() {
  const { t } = useI18n();
  const load = useServerFn(getClientPreview);
  const fetchRequests = useServerFn(listAccountRequests);
  const fetchBanks = useServerFn(listFiatBanks);
  const fetchExchanges = useServerFn(listFiatExchangeRequests);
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
  const banks = useQuery({
    queryKey: ["fiat", "banks", email],
    queryFn: () => fetchBanks({ data: { clientEmail: email } }),
    enabled: Boolean(email),
  });
  const exchanges = useQuery({
    queryKey: ["fiat-exchange-requests", email],
    queryFn: () => fetchExchanges({ data: { clientEmail: email } }),
    enabled: Boolean(email),
  });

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
        <PageHeader eyebrow={t("dash.clientArea")} title={t("fx.title")} subtitle={t("fx.subtitle")} />
        <div className="space-y-4">
          <FiatExchangeCard
            readOnly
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
      </div>
    </ClientPreviewShell>
  );
}