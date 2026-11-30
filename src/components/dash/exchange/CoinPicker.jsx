import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CurrencyMark } from "@/components/dash/banking/CurrencyMark";
import { ASSET_META } from "@/lib/crypto-assets";
import { cn } from "@/lib/utils";

/** The cryptocurrency choice: the coin mark, its ticker and its full name only. */
export function CoinPicker({ label, options = [], value, onChange }) {
  const [open, setOpen] = useState(false);
  const meta = ASSET_META[value] || { code: value, name: value };

  return (
    <div>
      {label && (
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
          {label}
        </span>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center gap-2.5 rounded-[3px] border border-input bg-white px-2.5 py-2 text-left transition hover:border-navy/30"
          >
            <CurrencyMark code={value} size={26} />
            <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
              <span className="text-[12.5px] font-semibold text-navy">{meta.code}</span>
              <span className="truncate text-[11px] text-navy/50">{meta.name}</span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-navy/40" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[240px] p-1">
          {options.map((code) => {
            const row = ASSET_META[code] || { code, name: code };
            const active = code === value;
            return (
              <button
                key={code}
                type="button"
                onClick={() => {
                  onChange(code);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-[3px] px-2 py-2 text-left transition hover:bg-navy/5",
                  active && "bg-navy/5",
                )}
              >
                <CurrencyMark code={code} size={24} />
                <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
                  <span className="text-[12px] font-semibold text-navy">{row.code}</span>
                  <span className="truncate text-[10.5px] text-navy/50">{row.name}</span>
                </span>
                {active && <Check className="h-3.5 w-3.5 shrink-0 text-dash-red" aria-hidden="true" />}
              </button>
            );
          })}
        </PopoverContent>
      </Popover>
    </div>
  );
}