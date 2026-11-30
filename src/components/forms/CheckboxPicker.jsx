import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { inputClass } from "@/components/dash/primitives";
import { cn } from "@/lib/utils";

/** A searchable list of tick boxes: any number of institutions can be marked. */
export function CheckboxPicker({ label, options = [], value = [], onChange, placeholder, emptyLabel }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? options.filter((name) => name.toLowerCase().includes(needle)) : options;
  }, [options, query]);

  const toggle = (name) =>
    onChange(value.includes(name) ? value.filter((item) => item !== name) : [...value, name]);

  return (
    <div>
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">{label}</span>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          // Typing a search never submits the record form.
          if (event.key === "Enter") event.preventDefault();
        }}
        placeholder={placeholder || t("cr.searchInstitutions")}
        autoComplete="off"
        className={cn(inputClass, "mb-1.5 h-8 text-[11.5px]")}
      />
      <div className="max-h-[128px] overflow-y-auto rounded-[3px] border border-dash-line bg-white">
        {visible.length === 0 ? (
          <p className="px-2.5 py-2 text-[11px] text-navy/45">{emptyLabel || t("cr.noMatches")}</p>
        ) : (
          visible.map((name) => {
            const checked = value.includes(name);
            return (
              <label
                key={name}
                className="flex cursor-pointer items-center gap-2 px-2.5 py-1.5 text-[11.5px] text-navy hover:bg-dash-bg/60"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(name)}
                  className="h-3.5 w-3.5 shrink-0 accent-[hsl(var(--dash-red))]"
                />
                <span className="truncate">{name}</span>
              </label>
            );
          })
        )}
      </div>
      {value.length > 0 && (
        <span className="mt-1 block text-[10.5px] text-navy/45">
          {value.length} {t("cr.selected")}
        </span>
      )}
    </div>
  );
}