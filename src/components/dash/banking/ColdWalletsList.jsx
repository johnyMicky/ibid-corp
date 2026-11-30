import { Card, CardHeader, money } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { Pill } from "@/components/dash/banking/Pill";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { InstitutionMark } from "@/components/dash/banking/InstitutionMark";

/** Self-custody wallets linked to the file, with the address and the balance in each. */
export function ColdWalletsList({ accounts }) {
  const { t } = useI18n();

  return (
    <Card className="h-full">
      <CardHeader title={t("bk.coldWallets")} subtitle={t("bk.coldWalletsSubtitle")} />

      {accounts.length === 0 ? (
        <p className="px-5 py-8 text-center text-[11.5px] text-navy/45">{t("bk.noWallets")}</p>
      ) : (
        <ul className="divide-y divide-dash-line">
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
                      {t("bk.accountLinked", { count: 1 })} · {account.asset || account.network || "—"}
                    </p>
                  </div>
                  <p className="flex shrink-0 items-center gap-1 text-[12px] tabular-nums text-navy">
                    <CurrencyMark code={currency} size={11} />
                    {money(account.confirmed + account.unconfirmed, currency)}
                  </p>
                </div>
                <p className="mt-1 truncate font-mono text-[10px] text-navy/45">{account.identifier || "—"}</p>
              </li>
            );
          })}
        </ul>
      )}

      <p className="border-t border-dash-line px-5 py-2.5 text-[10px] leading-relaxed text-navy/40">
        {t("bk.coldWalletsNote")}
      </p>
    </Card>
  );
}