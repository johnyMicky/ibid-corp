import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { countryOptions, filterCountries } from "@/lib/countries";

/**
 * Searchable country list shared by the country field and the phone dialing
 * code selector: typing filters by name, ISO code or dialing code, and the
 * arrow keys, Enter and Escape work without leaving the search box.
 */
export function CountryPicker({ onPick, selected, locale, searchPlaceholder, emptyLabel }) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef(null);

  const options = useMemo(() => countryOptions(locale), [locale]);
  const results = useMemo(() => filterCountries(options, query), [options, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const node = listRef.current?.querySelector('[data-active="true"]');
    node?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, results]);

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(Math.max(results.length - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = results[activeIndex];
      if (option) onPick(option.code);
    }
  };

  return (
    <div className="flex min-w-0 flex-col">
      <div className="border-b border-border p-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy/30" aria-hidden="true" />
          <input
            autoFocus
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="country-options"
            aria-autocomplete="list"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={searchPlaceholder}
            className="h-9 w-full rounded-[3px] border border-input bg-white pl-8 pr-2.5 text-[12.5px] text-navy placeholder:text-navy/30 focus:border-navy/40 focus:outline-none focus:ring-2 focus:ring-navy/5"
          />
        </div>
      </div>

      <div id="country-options" role="listbox" ref={listRef} className="max-h-[260px] overflow-y-auto overscroll-contain py-1">
        {results.length === 0 && (
          <p className="px-3 py-6 text-center text-[11.5px] leading-relaxed text-navy/45">{emptyLabel}</p>
        )}
        {results.map((option, index) => {
          const isActive = index === activeIndex;
          const isSelected = option.code === selected;
          return (
            <button
              key={option.code}
              type="button"
              role="option"
              aria-selected={isSelected}
              data-active={isActive}
              onClick={() => onPick(option.code)}
              onMouseEnter={() => setActiveIndex(index)}
              className={cn(
                "flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors",
                isActive ? "bg-dash-bg" : "bg-white",
                isSelected ? "text-navy" : "text-navy/75",
              )}
            >
              <span aria-hidden="true" className="text-[15px] leading-none">
                {option.flag}
              </span>
              <span className={cn("min-w-0 flex-1 truncate text-[12.5px]", isSelected && "font-medium")}>
                {option.name}
              </span>
              <span className="shrink-0 tabular-nums text-[11px] text-navy/40">+{option.dial}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}