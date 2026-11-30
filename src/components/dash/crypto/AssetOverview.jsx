import { AssetCards } from "./AssetCards";
import { PortfolioSummary } from "./PortfolioSummary";

/**
 * Total valuation card plus one card per asset. Presentational: the page owns
 * the currency, the prices and the holdings.
 */
export function AssetOverview({ rows, total, currency, onCurrencyChange, lastUpdated, stale, demo, count, refreshing }) {
  return (
    <div className="space-y-3">
      <PortfolioSummary
        currency={currency}
        onCurrencyChange={onCurrencyChange}
        total={total}
        lastUpdated={lastUpdated}
        stale={stale}
        demo={demo}
        count={count}
        refreshing={refreshing}
      />
      <AssetCards rows={rows} currency={currency} stale={stale} />
    </div>
  );
}