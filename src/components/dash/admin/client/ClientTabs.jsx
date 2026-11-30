import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

const TABS = [
  { key: "info", label: "dash.tabInfo" },
  { key: "note", label: "dash.tabNote" },
  { key: "account", label: "dash.tabAccount" },
  { key: "contact", label: "dash.tabContact" },
  { key: "document", label: "dash.tabDocument" },
  { key: "requests", label: "dash.tabRequests" },
];

/** The section bar of a client file: one panel of the record at a time. */
export function ClientTabs({ value, onChange, counts }) {
  const { t } = useI18n();

  return (
    <div className="mb-4 overflow-x-auto rounded-[3px] border border-dash-line bg-white">
      <div className="flex min-w-max items-stretch">
        {TABS.map((tab) => {
          const active = tab.key === value;
          const count = counts?.[tab.key] || 0;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onChange(tab.key)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-1.5 px-4 py-3 text-[11.5px] font-medium transition",
                active ? "text-navy" : "text-navy/50 hover:text-navy/80",
              )}
            >
              {t(tab.label)}
              {count > 0 && (
                <span
                  className={cn(
                    "rounded-[2px] px-1 py-[1px] text-[9.5px] tabular-nums",
                    active ? "bg-navy/10 text-navy/70" : "bg-navy/5 text-navy/45",
                  )}
                >
                  {count}
                </span>
              )}
              {active && <span className="absolute inset-x-2 bottom-0 h-[2px] bg-dash-red" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}