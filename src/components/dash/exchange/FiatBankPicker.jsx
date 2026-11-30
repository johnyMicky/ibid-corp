import { Check, Landmark } from "lucide-react";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { Field, Select } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const FIAT_CODES = ["USD", "EUR", "GBP"];

/**
 * The fiat side of a fiat exchange: which crypto-friendly bank account receives
 * the money, and the currency it is credited in.
 */
export function FiatBankPicker({ banks = [], value, onChange, currency, onCurrencyChange }) {
  const { t } = useI18n();
  if (!banks.length) return null;

  return (
    <div className="space-y-3">
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-dash-red">{t("fx.to")}</p>

      <Field label={t("fx.currency")}>
        <Select value={currency} onChange={(event) => onCurrencyChange(event.target.value)}>
          {FIAT_CODES.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </Select>
      </Field>

      <div>
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
          {t("fx.bank")}
        </span>
        <div className="space-y-1">
          {banks.map((bank) => {
            const active = bank.id === value;
            return (
              <button
                key={bank.id}
                type="button"
                onClick={() => onChange(bank.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-[3px] border px-2.5 py-2 text-left transition",
                  active ? "border-navy/40 bg-white" : "border-dash-line bg-white hover:border-navy/30",
                )}
              >
                <Landmark className="h-3.5 w-3.5 shrink-0 text-navy/35" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-medium text-navy">{bank.bank_name}</span>
                  <span className="block truncate text-[10.5px] text-navy/45">
                    {bank.account || bank.account_holder || "—"}
                  </span>
                </span>
                <CurrencyMark code={bank.currency} size={16} />
                {active && <Check className="h-3.5 w-3.5 shrink-0 text-dash-red" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}