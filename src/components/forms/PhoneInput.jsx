import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { interpretPhoneInput } from "@/lib/phone";
import { CountrySelect } from "./CountrySelect";

/**
 * International phone field: the selected country's flag and dialing code sit
 * at the left and can be changed on their own, the number itself is validated
 * against that region and stored in E.164 by the form that owns the state.
 */
export function PhoneInput({
  id,
  country,
  phone,
  onCountryChange,
  onPhoneChange,
  disabled = false,
  invalid = false,
  compact = false,
  placeholder,
  className,
}) {
  const { t } = useI18n();

  const handleChange = (event) => {
    const next = interpretPhoneInput(event.target.value, country);
    if (next.country && next.country !== country) onCountryChange(next.country);
    onPhoneChange(next.phone);
  };

  return (
    <div
      className={cn(
        "flex w-full items-stretch rounded-[3px] border bg-white transition-colors focus-within:border-navy/40 focus-within:ring-2 focus-within:ring-navy/5",
        invalid ? "border-brand/60" : "border-input",
        compact ? "h-9" : "h-11",
        className,
      )}
    >
      <CountrySelect
        variant="dial"
        value={country}
        onChange={onCountryChange}
        disabled={disabled}
        invalid={invalid}
      />
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        dir="ltr"
        value={phone}
        onChange={handleChange}
        disabled={disabled}
        placeholder={placeholder || t("cf.phonePlaceholder")}
        className={cn(
          "min-w-0 flex-1 rounded-r-[3px] bg-transparent px-2.5 text-navy placeholder:text-navy/25 focus:outline-none",
          compact ? "text-[12.5px]" : "text-[13px]",
        )}
      />
    </div>
  );
}