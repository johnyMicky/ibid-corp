import { useI18n } from "@/lib/i18n";
import { fiat, tokenAmount } from "@/lib/crypto-assets";
import { formatDateTime } from "../primitives";
import { AssetIcon } from "./AssetIcon";

export function AssetCards({ rows = [], currency = "USD", stale }) {
  const { t } = useI18n();

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => (
        <section key={row.code} className="rounded-[4px] border border-dash-line bg-white p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <AssetIcon asset={row.code} />
              <div>
                <p className="text-[12.5px] font-semibold text-navy">{row.name}</p>
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-navy/40">{row.code}</p>
              </div>
            </div>
            <p className="text-right text-[9px] uppercase tracking-[0.1em] text-navy/35">
              {row.lastUpdated ? formatDateTime(row.lastUpdated) : "—"}
            </p>
          </div>

          <p className="mt-4 font-mono text-[17px] leading-none text-navy">
            {tokenAmount(row.quantity, row.decimals)}
            <span className="ml-1.5 font-body text-[10px] uppercase tracking-[0.1em] text-navy/40">{row.code}</span>
          </p>

          <dl className="mt-3 space-y-1.5 border-t border-dash-line pt-3 text-[10.5px]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-navy/45">{t("cr.marketPrice")}</dt>
              <dd className="tabular-nums text-navy/70">{fiat(row.price, currency)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-navy/45">{t("cr.value")}</dt>
              <dd className="tabular-nums font-semibold text-navy">{fiat(row.value, currency)}</dd>
            </div>
          </dl>

          {stale && <p className="mt-2 text-[9.5px] text-amber-700">{t("cr.stale")}</p>}
        </section>
      ))}
    </div>
  );
}