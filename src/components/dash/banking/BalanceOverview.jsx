import { ArrowLeftRight, Landmark, Wallet } from "lucide-react";
import { Card } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { CoinBalanceStrip } from "@/components/dash/banking/CoinBalanceStrip";

const KINDS = [
  { key: "bank", icon: Landmark, label: "bk.kindBank" },
  { key: "exchange", icon: ArrowLeftRight, label: "bk.kindExchange" },
  { key: "wallet", icon: Wallet, label: "bk.kindWallet" },
];

/** The same recorded totals used by the client accounts and staff file. */
export function BalanceOverview({ balances, counts = {}, currency = "USD" }) {
  const { t } = useI18n();

  return (
    <Card className="overflow-hidden">
      <div className="h-[2px] bg-dash-red" aria-hidden="true" />
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-dash-line px-5 py-3">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-navy/45">{t("bk.fundsTitle")}</p>
        <p className="text-[10px] text-navy/40">{t("bk.holderNote")}</p>
      </div>

      <CoinBalanceStrip groups={balances.coinGroups} totals={balances.totals} currency={balances.currency} fx={balances.fx} />
      <div className="border-t border-dash-line">
        <div className="bg-white px-5 py-4">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">{t("bk.accountsHeld")}</p>
          <ul className="mt-2 space-y-1.5">
            {KINDS.map(({ key, icon: Icon, label }) => (
              <li key={key} className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-navy/55">
                  <Icon className="h-3 w-3 text-navy/30" aria-hidden="true" />
                  {t(label)}
                </span>
                <span className="tabular-nums font-medium text-navy">{counts[key] || 0}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}