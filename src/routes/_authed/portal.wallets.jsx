import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listPersonalWallets } from "@/lib/wallet-fns";
import { useI18n } from "@/lib/i18n";
import { MyWalletCards } from "@/components/dash/crypto/MyWalletCards";
import { Card, CardHeader, ErrorState, Loading, PageHeader } from "@/components/dash/primitives";
import { WalletLinkForm } from "@/components/dash/links/WalletLinkForm";

export const Route = createFileRoute("/_authed/portal/wallets")({
  head: () => ({ meta: [{ title: "My wallet addresses — IBID-CORP" }] }),
  component: ClientWalletsPage,
});

function ClientWalletsPage() {
  const { t } = useI18n();
  const list = useServerFn(listPersonalWallets);

  const query = useQuery({
    queryKey: ["personal-wallets", "me"],
    queryFn: () => list({ data: {} }),
  });

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("pw.clientTitle")} subtitle={t("pw.clientSub")} />

      {query.isLoading && <Loading rows={3} />}
      {query.isError && (
        <Card>
          <ErrorState onRetry={() => query.refetch()} />
        </Card>
      )}
      {query.data && (
        <div className="space-y-4">
          <MyWalletCards
            addresses={query.data.items || []}
            pendingCount={query.data.pendingCount || 0}
          />

          {query.data.pending?.length > 0 && (
            <Card>
              <CardHeader title={t("lk.pendingTitle")} subtitle={t("lk.pendingSub")} />
              <ul className="divide-y divide-dash-line">
                {query.data.pending.map((row) => (
                  <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-medium text-navy">
                        {row.label || row.asset} · {row.network}
                      </p>
                      <p className="truncate font-mono text-[10px] text-navy/45">{row.address}</p>
                    </div>
                    <span className="rounded-[2px] border border-amber-200 bg-amber-50 px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.08em] text-amber-700">
                      {t("lk.pendingTitle")}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <WalletLinkForm onSaved={() => query.refetch()} />
        </div>
      )}
    </div>
  );
}