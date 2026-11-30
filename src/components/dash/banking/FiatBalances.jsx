import { Card, CardHeader } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { fiat } from "@/lib/crypto-assets";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { InstitutionMark } from "@/components/dash/banking/InstitutionMark";

/** Which fiat accounts hold the balance, per currency. */
export function FiatBalances({ groups }) {
  const { t } = useI18n();

  return (
    <Card>
      <CardHeader title={t("bk.fiatTitle")} subtitle={t("bk.fiatSubtitle")} />
      {groups.length === 0 ? (
        <p className="px-5 py-8 text-center text-[11.5px] text-navy/45">{t("bk.noFiat")}</p>
      ) : (
        <ul className="divide-y divide-dash-line">
          {groups.map((group) => (
            <li key={group.currency} className="px-5 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <CurrencyMark code={group.currency} size={26} />
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-navy">{group.currency}</p>
                    <p className="truncate text-[10px] text-navy/40">
                      {group.accounts.map((account) => account.institution).join(" · ")}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[12px] tabular-nums text-navy">{fiat(group.confirmed, group.currency)}</p>
                  <p className="text-[10px] tabular-nums text-amber-700">
                    + {fiat(group.unconfirmed, group.currency)} {t("bk.unconfirmed").toLowerCase()}
                  </p>
                </div>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {group.accounts.map((account) => (
                  <span
                    key={account.id}
                    className="inline-flex items-center gap-1 rounded-[2px] border border-dash-line px-1.5 py-[1px] text-[9px] text-navy/50"
                  >
                    <InstitutionMark name={account.institution} size={14} />
                    {account.institution} · {account.currency}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}