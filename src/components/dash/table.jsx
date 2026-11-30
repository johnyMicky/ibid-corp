import { Search } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { btn, inputClass } from "./primitives";

export function Toolbar({ search, onSearch, placeholder, children }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-dash-line px-4 py-3">
      {onSearch && (
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy/25" />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder={placeholder || t("dash.search")}
            className={`${inputClass} pl-8`}
          />
        </div>
      )}
      {children}
    </div>
  );
}

export function TableShell({ headers, children, loading, empty, isEmpty, footer }) {
  return (
    <div className="overflow-hidden rounded-[4px] border border-dash-line bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr>
              {headers.map((header) => (
                <th
                  key={header}
                  className="border-b border-dash-line px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/35"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={headers.length} className="px-4 py-6">
                  <div className="space-y-2">
                    {[0, 1, 2].map((key) => (
                      <div key={key} className="h-8 animate-pulse rounded-[3px] bg-navy/5" />
                    ))}
                  </div>
                </td>
              </tr>
            ) : isEmpty ? (
              <tr>
                <td colSpan={headers.length} className="px-4 py-10 text-center text-[11.5px] text-navy/45">
                  {empty}
                </td>
              </tr>
            ) : (
              children
            )}
          </tbody>
        </table>
      </div>
      {footer}
    </div>
  );
}

export function Pagination({ page, total, onPage }) {
  const { t } = useI18n();
  if (!total || total <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-dash-line px-4 py-2.5">
      <span className="text-[10.5px] tabular-nums text-navy/45">{t("dash.pageOf", { page, total })}</span>
      <div className="flex gap-1.5">
        <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} className={btn.small}>
          {t("dash.prev")}
        </button>
        <button type="button" onClick={() => onPage(page + 1)} disabled={page >= total} className={btn.small}>
          {t("dash.next")}
        </button>
      </div>
    </div>
  );
}

export function FilterSelect({ value, onChange, options, allLabel }) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${inputClass} w-auto min-w-[150px]`}
    >
      <option value="">{allLabel}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}