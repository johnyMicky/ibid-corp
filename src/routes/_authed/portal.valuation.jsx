import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPortfolio, setPreferredCurrency } from "@/lib/crypto-fns";
import { useI18n } from "@/lib/i18n";
import { fiat } from "@/lib/crypto-assets";
import { AssetIcon } from "@/components/dash/crypto/AssetIcon";
import { AssetOverview } from "@/components/dash/crypto/AssetOverview";
import { AddressList } from "@/components/dash/crypto/AddressList";
import { Card, CardHeader, ErrorState, Loading, PageHeader, btn, formatDateTime } from "@/components/dash/primitives";

export const Route = createFileRoute("/_authed/portal/valuation")({
  head: () => ({ meta: [{ title: "Asset overview — IBID-CORP" }] }),
  component: ClientValuationPage,
});

function ClientValuationPage() {
  const { t } = useI18n();
  const fetchPortfolio = useServerFn(getPortfolio);
  const saveCurrency = useServerFn(setPreferredCurrency);
  const [currency, setCurrency] = useState("");

  const query = useQuery({
    queryKey: ["portfolio", currency],
    queryFn: () => fetchPortfolio({ data: currency ? { currency } : {} }),
    refetchInterval: 60000,
  });

  const change = (next) => {
    setCurrency(next);
    saveCurrency({ data: { currency: next } }).catch(() => null);
  };

  const data = query.data;
  const rows = data?.portfolio?.rows || [];
  const empty = rows.every((row) => !row.quantity);

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.clientArea")}
        title={t("cr.overview")}
        subtitle={t("cr.overviewSub")}
        actions={
          <Link to="/portal/crypto-history" className={btn.ghost}>
            {t("cr.fullHistory")}
          </Link>
        }
      />

      {query.isLoading && <Loading rows={4} />}
      {query.isError && <Card><ErrorState onRetry={() => query.refetch()} /></Card>}

      {data && (
        <div className="space-y-4">
          <AssetOverview
            rows={rows}
            total={data.portfolio.total}
            currency={data.currency}
            onCurrencyChange={change}
            lastUpdated={data.portfolio.lastUpdated}
            stale={data.rates?.stale}
            demo={data.isDemo}
            count={data.recordCount}
            refreshing={query.isFetching}
          />

          {empty && <p className="text-[11px] text-navy/45">{t("cr.noHoldings")}</p>}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader
                title={t("cr.addresses")}
                subtitle={t("cr.addressesSub")}
              />
              <AddressList addresses={data.addresses || []} />
              <p className="border-t border-dash-line px-5 py-2.5 text-[10px] leading-relaxed text-navy/40">
                {t("cr.verifiedOnly")}
              </p>
            </Card>

            <Card>
              <CardHeader
                title={t("cr.recent")}
                subtitle={`${data.recordCount} ${t("cr.records")}`}
                action={
                  <Link to="/portal/crypto-history" className="text-[10.5px] font-medium text-dash-red hover:underline">
                    {t("cr.fullHistory")}
                  </Link>
                }
              />
              {!data.recent?.length ? (
                <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("cr.empty")}</p>
              ) : (
                <ul className="divide-y divide-dash-line">
                  {data.recent.map((record) => (
                    <li key={record.id} className="flex items-start gap-2.5 px-5 py-3">
                      <AssetIcon asset={record.asset} size={22} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11.5px] text-navy">
                          {record.description || t(`cr.t.${record.record_type || "research"}`)}
                        </p>
                        <p className="text-[10px] text-navy/40">
                          {record.public_id} · {formatDateTime(record.transaction_date || record.created_date)}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] tabular-nums text-navy/70">
                        {fiat(record.original_usd, "USD")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <p className="text-[10px] leading-relaxed text-navy/40">{t("val.disclaimer")}</p>
        </div>
      )}
    </div>
  );
}