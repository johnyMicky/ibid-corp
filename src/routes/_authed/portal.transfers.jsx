import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPortfolio } from "@/lib/crypto-fns";
import { listAccountRequests } from "@/lib/account-fns";
import { listExchangeRequests } from "@/lib/exchange-fns";
import { buildExchangeWallets } from "@/lib/exchange-wallets";
import { useI18n } from "@/lib/i18n";
import { TransfersView } from "@/components/dash/banking/TransfersView";

export const Route = createFileRoute("/_authed/portal/transfers")({
  head: () => ({ meta: [{ title: "Withdraw / Deposit — IBID-CORP" }] }),
  component: TransfersPage,
});

function TransfersPage() {
  const { t } = useI18n();
  const fetchPortfolio = useServerFn(getPortfolio);
  const fetchRequests = useServerFn(listAccountRequests);
  const fetchExchanges = useServerFn(listExchangeRequests);

  const portfolio = useQuery({ queryKey: ["accounts", "portfolio"], queryFn: () => fetchPortfolio({ data: {} }) });
  const requests = useQuery({ queryKey: ["account-requests"], queryFn: () => fetchRequests({ data: {} }) });
  const exchanges = useQuery({ queryKey: ["exchange-requests"], queryFn: () => fetchExchanges({ data: {} }) });

  const currency = portfolio.data?.currency || "USD";
  const confirmedRows = portfolio.data?.portfolio?.rows || [];

  const wallets = useMemo(
    () => buildExchangeWallets(confirmedRows, requests.data?.items || [], t("ex.mainAccount")),
    [confirmedRows, requests.data, t],
  );

  return <TransfersView wallets={wallets} requests={requests} exchanges={exchanges} currency={currency} />;
}
