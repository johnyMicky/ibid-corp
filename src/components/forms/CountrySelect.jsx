import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { countryName, dialCodeFor, flagEmoji } from "@/lib/countries";
import { useI18n } from "@/lib/i18n";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CountryPicker } from "./CountryPicker";

/**
 * Country selector with flags, translated names and search by name, ISO code or
 * dialing code. `variant="dial"` renders the compact flag + dialing code chip
 * used at the left of the phone field.
 */
export function CountrySelect({
  id,
  value,
  onChange,
  variant = "field",
  compact = false,
  disabled = false,
  invalid = false,
  placeholder,
  searchPlaceholder,
  emptyLabel,
  className,
}) {
  const { t, language } = useI18n();
  const [open, setOpen] = useState(false);

  const selected = value ? String(value).toUpperCase() : "";
  const flag = flagEmoji(selected);
  const dial = dialCodeFor(selected);

  const triggerClass =
    variant === "dial"
      ? cn(
          "flex h-full shrink-0 items-center gap-1.5 rounded-l-[3px] border-r px-2.5 text-[12.5px] text-navy transition-colors hover:bg-slate-50 disabled:opacity-60",
          invalid ? "border-brand/50" : "border-input",
        )
      : cn(
          "flex w-full items-center justify-between gap-2 rounded-[3px] border bg-white px-2.5 text-left text-navy transition-colors hover:border-navy/30 focus:outline-none focus:ring-2 focus:ring-navy/5 disabled:opacity-60",
          compact ? "h-9 text-[12.5px]" : "h-11 text-[13px]",
          invalid ? "border-brand/60" : "border-input",
          className,
        );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-label={variant === "dial" ? t("cf.changeDialCode") : undefined}
          className={triggerClass}
        >
          {variant === "dial" ? (
            <>
              <span aria-hidden="true" className="text-[15px] leading-none">
                {flag || "🌐"}
              </span>
              <span className="tabular-nums">{dial ? `+${dial}` : "+"}</span>
              <ChevronDown className="h-3 w-3 text-navy/40" aria-hidden="true" />
            </>
          ) : (
            <>
              <span className="flex min-w-0 items-center gap-2">
                {selected && (
                  <span aria-hidden="true" className="text-[15px] leading-none">
                    {flag}
                  </span>
                )}
                <span className={cn("truncate", !selected && "text-navy/30")}>
                  {selected ? countryName(selected, language) : placeholder || t("cf.selectCountry")}
                </span>
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-navy/35" aria-hidden="true" />
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        collisionPadding={8}
        className={cn("p-0", variant === "dial" ? "w-[300px]" : "w-[var(--radix-popover-trigger-width)] min-w-[260px]")}
      >
        <CountryPicker
          onPick={(code) => {
            onChange(code);
            setOpen(false);
          }}
          selected={selected}
          locale={language}
          searchPlaceholder={searchPlaceholder || t("cf.searchCountry")}
          emptyLabel={emptyLabel || t("cf.noCountry")}
        />
      </PopoverContent>
    </Popover>
  );
}