import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { Card, CardHeader, money } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { Pill } from "@/components/dash/banking/Pill";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { InstitutionMark } from "@/components/dash/banking/InstitutionMark";

const actionClass =
  "inline-flex h-7 items-center gap-1 rounded-[3px] border border-dash-line px-2 text-[10px] font-medium text-navy/45";

/** One linked-account list: exchanges, banks or wallets, each with its balance and actions. */
export function LinkedAccountsCard({ title, subtitle, accounts, emptyLabel, action }) {
  const { t } = useI18n();

  return (
    <Card className="flex h-full flex-col">
      <CardHeader title={title} subtitle={subtitle} action={action} />

      {accounts.length === 0 ? (
        <p className="px-5 py-8 text-center text-[11.5px] text-navy/45">{emptyLabel}</p>
      ) : (
        <ul className="flex-1 divide-y divide-dash-line">
          {accounts.map((account) => {
            const currency = account.currency || "USD";
            const verified = account.whitelisted || account.status === "linked";
            return (
              <li key={account.id} className="px-5 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <InstitutionMark name={account.institution} size={20} />
                      <p className="truncate text-[12.5px] font-medium text-navy">{account.institution}</p>
                      <Pill tone={verified ? "green" : "amber"}>
                        {verified ? t("bk.verified") : t("bk.notVerified")}
                      </Pill>
                    </div>
                    <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.1em] text-navy/40">
                      {t("bk.accountLinked", { count: 1 })} · {account.asset || account.currency || "—"}
                      {account.region ? ` · ${account.region}` : ""}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-navy/45">
                      {account.identifier || account.reference || "—"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="flex items-center justify-end gap-1 text-[12px] tabular-nums text-navy">
                      <CurrencyMark code={currency} size={11} />
                      {money(account.confirmed + account.unconfirmed, currency)}
                    </p>
                    {account.unconfirmed > 0 && (
                      <p className="text-[10px] tabular-nums text-amber-700">
                        +{money(account.unconfirmed, currency)} {t("bk.unconfirmed").toLowerCase()}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-2 flex gap-1.5">
                  <button type="button" disabled title={t("bk.readOnly")} className={actionClass}>
                    <ArrowDownToLine className="h-3 w-3" aria-hidden="true" />
                    {t("bk.deposit")}
                  </button>
                  <button type="button" disabled title={t("bk.readOnly")} className={actionClass}>
                    <ArrowUpFromLine className="h-3 w-3" aria-hidden="true" />
                    {t("bk.withdraw")}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}