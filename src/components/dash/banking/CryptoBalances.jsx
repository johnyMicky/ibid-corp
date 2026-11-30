import { Card, CardHeader } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { assetMeta, fiat, tokenAmount } from "@/lib/crypto-assets";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";

/** Which cryptocurrency the balance is held in, with its confirmed share. */
export function CryptoBalances({ groups, totals, currency }) {
  const { t } = useI18n();
  const rows = groups.map(({ code, coin, fiat: amounts }) => ({
    ...assetMeta(code), code, quantity: coin.confirmed,
    confirmed: amounts.confirmed, unconfirmed: amounts.unconfirmed, holders: [],
  }));
  const total = totals.confirmed;

  return (
    <Card>
      <CardHeader title={t("ac.totalConfirmedBalance")} subtitle={t("bk.cryptoSubtitle")} action={
        <span className="font-heading text-[18px] leading-none tabular-nums text-navy">{fiat(total, currency)}</span>
      } />
      {rows.length === 0 ? (
        <p className="px-5 py-8 text-center text-[11.5px] text-navy/45">{t("bk.noCrypto")}</p>
      ) : (
        <ul className="divide-y divide-dash-line">
          {rows.map((row) => (
            <li key={row.code} className="px-5 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <CurrencyMark code={row.code} size={28} />
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-navy">
                      {row.name} <span className="text-navy/40">{row.code}</span>
                    </p>
                    <p className="truncate text-[10px] text-navy/40">
                      {row.holders.length ? row.holders.join(", ") : t("bk.noCustodian")}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[12px] tabular-nums text-navy">
                    {tokenAmount(row.quantity, row.decimals)} {row.code}
                  </p>
                  <p className="text-[10px] tabular-nums text-navy/40">{fiat(row.confirmed, currency)}</p>
                </div>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[9.5px] tabular-nums">
                {row.confirmed > 0 && (
                  <span className="text-emerald-700">
                    {t("bk.confirmed")} {fiat(row.confirmed, currency)}
                  </span>
                )}
                {row.unconfirmed > 0 && (
                  <span className="text-amber-700">
                    {t("bk.unconfirmed")} {fiat(row.unconfirmed, currency)}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}