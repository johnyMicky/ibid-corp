import { assetMeta, fiat, tokenAmount } from "@/lib/crypto-assets";
import { useI18n } from "@/lib/i18n";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";

/**
 * The client's recorded balance per cryptocurrency: every case and record filed
 * in that coin adds up here, so a BTC file reads in BTC and an ETH file in ETH.
 */
export function CoinBalanceStrip({ groups = [], totals, currency = "USD", updatedAt, fx }) {
  const { t } = useI18n();

  return (
    <div className="grid gap-px bg-dash-line sm:grid-cols-2 xl:grid-cols-3">
      <div className="grid gap-px bg-dash-line sm:col-span-2 sm:grid-cols-2 xl:col-span-3 xl:grid-cols-4">
        <div className="bg-white px-5 py-4">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">
            {t("ac.totalSourceOfFunds")}
          </p>
          <p className="mt-2 font-heading text-[22px] leading-none tabular-nums text-navy">
            {fiat(totals.lost, currency)}
          </p>
        </div>
        <div className="bg-white px-5 py-4">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">
            {t("ac.totalTargetAmount")}
          </p>
          <p className="mt-2 font-heading text-[22px] leading-none tabular-nums text-navy">
            {fiat(totals.target, currency)}
          </p>
        </div>
        <div className="bg-white px-5 py-4">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">
            {t("ac.totalConfirmedBalance")}
          </p>
          <p className="mt-2 font-heading text-[24px] leading-none tabular-nums text-emerald-700">
            {fiat(totals.confirmed, currency)}
          </p>
        </div>
        <div className="bg-white px-5 py-4">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">
            {t("ac.totalUnconfirmed")}
          </p>
          <p className="mt-2 font-heading text-[22px] leading-none tabular-nums text-amber-700">
            {fiat(totals.unconfirmed, currency)}
          </p>
        </div>
      </div>
      {groups.map(({ code, coin, fiat: fiatTotals }) => {
        const decimals = assetMeta(code).decimals;
        return (
          <div key={code} className="bg-white px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-navy/40">
                {assetMeta(code).name}
              </p>
              <CurrencyMark code={code} size={15} />
            </div>

            <p className="mt-2 text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
              {t("ac.confirmedBalance")}
            </p>
            <p className="mt-1 font-heading text-[24px] leading-none tabular-nums text-emerald-700">
              {tokenAmount(coin.confirmed, decimals)}
              <span className="ml-1 text-[12px] font-semibold">{code}</span>
            </p>
            <p className="mt-1 text-[10px] tabular-nums text-navy/45">{fiat(fiatTotals.confirmed, currency)}</p>

            <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-dash-line pt-2">
              <div>
                <dt className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-navy/40">
                  {t("ac.sourceOfFunds")}
                </dt>
                <dd className="mt-0.5 text-[11px] font-medium tabular-nums text-navy">
                  {tokenAmount(coin.lost, decimals)} {code}
                </dd>
              </div>
              <div>
                <dt className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-navy/40">
                  {t("ac.unconfirmed")}
                </dt>
                <dd className="mt-0.5 text-[11px] font-medium tabular-nums text-amber-700">
                  {tokenAmount(coin.unconfirmed, decimals)} {code}
                </dd>
              </div>
            </dl>
          </div>
        );
      })}
      {fx?.referenceDate && (
        <p className="bg-white px-5 py-3 text-[10px] text-navy/45 sm:col-span-2 xl:col-span-3">
          {fx.source} · {fx.referenceDate}{fx.stale ? ` · ${t("um.staleRates")}` : ""}
        </p>
      )}
      {updatedAt && (
        <p className="bg-white px-5 py-3 text-[10px] text-navy/40 sm:col-span-2 xl:col-span-3">
          {t("ac.prices", { time: updatedAt })}
        </p>
      )}
    </div>
  );
}