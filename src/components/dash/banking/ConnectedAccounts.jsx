import { Card, CardHeader, formatDate, money } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { Pill } from "@/components/dash/banking/Pill";
import { InstitutionMark } from "@/components/dash/banking/InstitutionMark";

const KIND_LABEL = { bank: "bk.kindBank", exchange: "bk.kindExchange", wallet: "bk.kindWallet" };

/** Every account connected in the client's name, with its reference and balances. */
export function ConnectedAccounts({ accounts }) {
  const { t } = useI18n();

  return (
    <Card>
      <CardHeader title={t("bk.allAssets")} subtitle={t("bk.allAssetsSubtitle")} />
      {accounts.length === 0 ? (
        <p className="px-5 py-8 text-center text-[11.5px] text-navy/45">{t("bk.noAccounts")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className="border-b border-dash-line text-[9px] uppercase tracking-[0.14em] text-navy/40">
                <th className="px-5 py-2 font-semibold">{t("bk.account")}</th>
                <th className="px-3 py-2 font-semibold">{t("bk.holder")}</th>
                <th className="px-3 py-2 font-semibold">{t("bk.reference")}</th>
                <th className="px-3 py-2 text-right font-semibold">{t("bk.balance")}</th>
                <th className="px-3 py-2 text-right font-semibold">{t("bk.pending")}</th>
                <th className="px-5 py-2 font-semibold">{t("bk.status")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dash-line">
              {accounts.map((account) => (
                <tr key={account.id} className="text-[11.5px]">
                  <td className="px-5 py-2.5">
                    <div className="flex items-center gap-2">
                      <InstitutionMark name={account.institution} size={22} />
                      <div className="min-w-0">
                        <p className="font-medium text-navy">{account.institution}</p>
                        <p className="text-[9px] uppercase tracking-[0.1em] text-navy/40">
                          {t(KIND_LABEL[account.kind] || "bk.kindBank")}
                          {account.asset || account.currency ? ` · ${account.asset || account.currency}` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-navy/70">{account.holder || "—"}</td>
                  <td className="px-3 py-2.5">
                    <p className="font-mono text-[10.5px] text-navy/70">{account.identifier || "—"}</p>
                    <p className="text-[9px] uppercase tracking-[0.08em] text-navy/35">{account.reference || ""}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-navy">
                    {account.currency ? money(account.confirmed, account.currency) : "—"}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-amber-700">
                    {account.currency ? money(account.unconfirmed, account.currency) : "—"}
                  </td>
                  <td className="px-5 py-2.5">
                    <div className="flex flex-wrap items-center gap-1">
                      <Pill tone={account.status === "linked" ? "green" : "amber"}>
                        {account.status === "linked" ? t("bk.linked") : t("bk.awaiting")}
                      </Pill>
                      {account.kind === "exchange" && account.whitelisted && (
                        <Pill tone="blue">{t("bk.whitelisted")}</Pill>
                      )}
                    </div>
                    <p className="mt-1 text-[9px] text-navy/35">{formatDate(account.syncedAt)}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}