import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { CoinPicker } from "@/components/dash/exchange/CoinPicker";
import { Field, Select } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { tokenAmount } from "@/lib/crypto-assets";
import { cryptoDecimals } from "@/lib/crypto-catalog";

/**
 * One side of an exchange: the cryptocurrency, and the account that holds it.
 * The account is only a choice when the client holds more than one in that crypto.
 */
export function WalletPicker({
  title,
  options = [],
  wallets = [],
  asset,
  onAssetChange,
  accounts = [],
  accountId,
  onAccountChange,
}) {
  const { t } = useI18n();
  const decimals = cryptoDecimals(asset);
  const account = accounts.find((row) => row.id === accountId) || accounts[0] || null;

  return (
    <div className="space-y-3">
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-dash-red">{title}</p>

      <CoinPicker label={t("ex.asset")} options={options} value={asset} onChange={onAssetChange} />

      {accounts.length > 1 ? (
        <Field label={t("ex.account")}>
          <Select value={account?.id || ""} onChange={(event) => onAccountChange(event.target.value)}>
            {accounts.map((row) => (
              <option key={row.id} value={row.id}>
                {`${row.label} · ${tokenAmount(row.quantity, decimals)} ${asset}`}
              </option>
            ))}
          </Select>
        </Field>
      ) : accounts.length === 1 ? (
        <div className="flex items-center justify-between gap-2 rounded-[3px] border border-dash-line bg-white px-2.5 py-2">
          <span className="truncate text-[12px] text-navy">{accounts[0].label}</span>
          <span className="flex shrink-0 items-center gap-1.5 text-[11.5px] tabular-nums text-navy/55">
            <CurrencyMark code={asset} size={13} />
            {tokenAmount(accounts[0].quantity, decimals)}
          </span>
        </div>
      ) : (
        <p className="rounded-[3px] border border-dashed border-dash-line px-2.5 py-2 text-[10.5px] leading-relaxed text-navy/45">
          {t("ex.newAccountHint", { asset })}
        </p>
      )}
    </div>
  );
}