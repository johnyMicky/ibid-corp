import { ArrowLeftRight, Landmark, Wallet } from "lucide-react";
import { Card } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { fiat, tokenAmount } from "@/lib/crypto-assets";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";

const KINDS = [
  { key: "bank", icon: Landmark, label: "bk.kindBank" },
  { key: "exchange", icon: ArrowLeftRight, label: "bk.kindExchange" },
  { key: "wallet", icon: Wallet, label: "bk.kindWallet" },
];

const amountOf = (row, mode) =>
  mode === "connected" ? row.quantity : mode === "confirmed" ? row.confirmedQuantity : row.unconfirmedQuantity;

const valueOf = (row, mode) =>
  mode === "connected" ? row.confirmed + row.unconfirmed : row[mode];

/** One column of crypto amounts: token quantities first, their value underneath. */
function TokenLines({ rows, mode, currency }) {
  const { t } = useI18n();
  const visible = rows.filter((row) => amountOf(row, mode) > 0);

  if (!visible.length) {
    const empty =
      mode === "confirmed" ? t("bk.noneConfirmed") : mode === "unconfirmed" ? t("bk.noneUnconfirmed") : t("bk.noCrypto");
    return <p className="mt-2 text-[11.5px] text-navy/40">{empty}</p>;
  }

  return (
    <ul className="mt-2 space-y-2">
      {visible.map((row) => (
        <li key={row.code} className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/45">
            <CurrencyMark code={row.code} size={14} />
            {row.code}
          </span>
          <span className="text-right">
            <span className="block font-heading text-[19px] leading-none tabular-nums text-navy">
              {tokenAmount(amountOf(row, mode), row.decimals)}
            </span>
            <span className="mt-0.5 flex items-center justify-end gap-1 text-[9.5px] tabular-nums text-navy/40">
              <CurrencyMark code={currency} size={10} />
              {fiat(valueOf(row, mode), currency)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** One funds strip, always in crypto: connected, confirmed and unconfirmed side by side. */
export function BalanceOverview({ crypto = [], counts = {}, currency = "USD" }) {
  const { t } = useI18n();

  const columns = [
    { label: t("bk.connectedTotal"), mode: "connected", hint: t("bk.connectedHint") },
    { label: t("bk.confirmed"), mode: "confirmed", hint: t("bk.confirmedHint") },
    { label: t("bk.unconfirmed"), mode: "unconfirmed", hint: t("bk.unconfirmedHint") },
  ];

  return (
    <Card className="overflow-hidden">
      <div className="h-[2px] bg-dash-red" aria-hidden="true" />
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-dash-line px-5 py-3">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-navy/45">{t("bk.fundsTitle")}</p>
        <p className="text-[10px] text-navy/40">{t("bk.holderNote")}</p>
      </div>

      <div className="grid gap-px bg-dash-line sm:grid-cols-2 xl:grid-cols-4">
        {columns.map((column) => (
          <div key={column.label} className="bg-white px-5 py-4">
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">{column.label}</p>
            <TokenLines rows={crypto} mode={column.mode} currency={currency} />
            <p className="mt-2 text-[10px] leading-relaxed text-navy/40">{column.hint}</p>
          </div>
        ))}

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