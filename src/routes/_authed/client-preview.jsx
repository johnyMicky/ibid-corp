import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye, Plus } from "lucide-react";
import { getClientPreview } from "@/lib/preview-fns";
import { useI18n } from "@/lib/i18n";
import { ClientPreviewShell } from "@/components/dash/ClientPreviewShell";
import { PreviewFeeds } from "@/components/dash/preview/PreviewFeeds";
import { MyWalletCards } from "@/components/dash/crypto/MyWalletCards";
import { ClientFileMasthead } from "@/components/dash/preview/ClientFileMasthead";
import { CaseMetricsStrip } from "@/components/dash/preview/CaseMetricsStrip";
import { AgentCard } from "@/components/dash/preview/AgentCard";
import { CaseRecordTimeline } from "@/components/dash/preview/CaseRecordTimeline";
import { TradingHistoryCard } from "@/components/dash/preview/TradingHistoryCard";
import { ClientDetailsCard } from "@/components/dash/preview/ClientDetailsCard";
import { VerificationCard } from "@/components/dash/preview/VerificationCard";
import { BalanceOverview } from "@/components/dash/banking/BalanceOverview";
import { CryptoBalances } from "@/components/dash/banking/CryptoBalances";
import { FiatBalances } from "@/components/dash/banking/FiatBalances";
import { ConnectedAccounts } from "@/components/dash/banking/ConnectedAccounts";
import { LinkedAccountsCard } from "@/components/dash/banking/LinkedAccountsLists";
import { ColdWalletsList } from "@/components/dash/banking/ColdWalletsList";
import { Card, EmptyState, ErrorState, Loading } from "@/components/dash/primitives";
import { cryptoBalances, groupFiatAccounts, kindCounts, normalizeAccounts } from "@/lib/banking";

export const Route = createFileRoute("/_authed/client-preview")({
  head: () => ({ meta: [{ title: "Client file preview — IBID-CORP" }] }),
  component: ClientPreviewPage,
});

function ClientPreviewPage() {
  const { t } = useI18n();
  const load = useServerFn(getClientPreview);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["client-preview"],
    queryFn: () => load({ data: {} }),
  });

  if (isLoading) {
    return (
      <ClientPreviewShell>
        <Loading rows={5} />
      </ClientPreviewShell>
    );
  }

  if (isError) {
    return (
      <ClientPreviewShell>
        <Card>
          <ErrorState onRetry={() => refetch()} />
        </Card>
      </ClientPreviewShell>
    );
  }

  if (!data) {
    return (
      <ClientPreviewShell>
        <Card>
          <EmptyState icon={Eye} title={t("pv.noDemoClient")} />
        </Card>
      </ClientPreviewShell>
    );
  }

  const currency = data.profile.preferred_currency || "USD";
  const accounts = normalizeAccounts(data.linked);
  const cryptoRows = cryptoBalances(data.crypto, accounts, currency);
  const primaryCase = data.cases.find((row) => !["completed", "closed"].includes(row.status)) || data.cases[0] || null;
  const verified = data.wallets.length > 0 || accounts.some((account) => account.whitelisted);

  const counts = { verified: 0, documented: 0, reported: 0 };
  data.crypto.forEach((record) => {
    if (record.verification_status === "verified" || record.verification_status === "confirmed_recovery") {
      counts.verified += 1;
    } else if (record.verification_status === "documented") {
      counts.documented += 1;
    } else {
      counts.reported += 1;
    }
  });

  const openCases = data.cases.filter((record) => !["completed", "closed"].includes(record.status)).length;

  return (
    <ClientPreviewShell profile={data.profile}>
      <div className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ClientFileMasthead
              profile={data.profile}
              linked={accounts}
              openCases={openCases}
              verified={verified}
            />
          </div>
          <AgentCard record={primaryCase} agent={data.agent} />
        </div>

        <CaseMetricsStrip record={primaryCase} profile={data.profile} />

        <BalanceOverview crypto={cryptoRows} counts={kindCounts(accounts)} currency={currency} />

        <div className="grid gap-4 lg:grid-cols-2">
          <CryptoBalances groups={cryptoRows} currency={currency} />
          <FiatBalances groups={groupFiatAccounts(accounts)} />
        </div>

        <ConnectedAccounts accounts={accounts} />

        <div className="grid gap-4 lg:grid-cols-2">
          <LinkedAccountsCard
            title={t("bk.linkedExchangersTitle")}
            subtitle={t("bk.linkedExchangersSubtitle")}
            accounts={accounts.filter((account) => account.kind === "exchange")}
            emptyLabel={t("bk.noExchangers")}
            action={
              <button
                type="button"
                disabled
                title={t("bk.readOnly")}
                className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-dash-line px-2.5 text-[11px] font-medium text-navy/40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {t("bk.linkExchanger")}
              </button>
            }
          />
          <LinkedAccountsCard
            title={t("bk.linkedBanksTitle")}
            subtitle={t("bk.banksSubtitle")}
            accounts={accounts.filter((account) => account.kind === "bank")}
            emptyLabel={t("bk.noBanks")}
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <TradingHistoryCard records={data.crypto} currency={currency} />
          </div>
          <ColdWalletsList accounts={accounts.filter((account) => account.kind === "wallet")} />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <CaseRecordTimeline items={data.activity} />
          </div>
          <div className="space-y-4">
            <ClientDetailsCard profile={data.profile} />
            <VerificationCard
              counts={counts}
              walletsVerified={data.wallets.length}
              walletsTotal={data.wallets.length + (data.pendingWallets || 0)}
            />
          </div>
        </div>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[12.5px] font-semibold text-navy">{t("cf.wallets")}</h2>
            <span className="text-[10.5px] tabular-nums text-navy/40">{data.wallets.length}</span>
          </div>
          <MyWalletCards addresses={data.wallets} pendingCount={data.pendingWallets || 0} />
        </section>

        <PreviewFeeds
          readOnly
          cases={data.cases}
          documents={data.documents}
          messages={data.messages}
          notifications={data.notifications}
        />

        <p className="rounded-[3px] border border-dashed border-dash-line bg-white px-4 py-3 text-[10.5px] leading-relaxed text-navy/45">
          {t("dash.findingsDisclaimer")}
        </p>
      </div>
    </ClientPreviewShell>
  );
}