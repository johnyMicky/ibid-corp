import { AlertTriangle, RefreshCw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CURRENCIES, fiat } from "@/lib/crypto-assets";
import { formatDateTime } from "../primitives";

export function PortfolioSummary({
  currency,
  onCurrencyChange,
  total,
  lastUpdated,
  stale,
  demo,
  count,
  refreshing,
}) {
  const { t } = useI18n();

  return (
    <section className="overflow-hidden rounded-[4px] bg-dash-navy">
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-white/45">{t("cr.total")}</p>
            <p className="mt-2 font-heading text-[36px] leading-none tabular-nums text-white sm:text-[42px]">
              {fiat(total, currency)}
            </p>
            <p className="mt-2 max-w-[460px] text-[10.5px] leading-relaxed text-white/45">{t("cr.estimated")}</p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            {demo && (
              <span className="inline-flex items-center rounded-[2px] border border-amber-300/40 bg-amber-300/10 px-2 py-[3px] text-[9px] font-bold uppercase tracking-[0.12em] text-amber-200">
                {t("demo.banner")}
              </span>
            )}
            <div className="inline-flex overflow-hidden rounded-[3px] border border-white/20">
              {CURRENCIES.map((option) => (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => onCurrencyChange?.(option.code)}
                  aria-pressed={currency === option.code}
                  title={option.label}
                  className={cn(
                    "px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition",
                    currency === option.code
                      ? "bg-white text-dash-navy"
                      : "text-white/60 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {option.code}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1.5 border-t border-white/10 pt-3 text-[10px] text-white/45">
          <span>
            {t("cr.lastUpdate")}: {lastUpdated ? formatDateTime(lastUpdated) : "—"}
          </span>
          {count !== undefined && (
            <span>
              {count} {t("cr.records")}
            </span>
          )}
          {stale && (
            <span className="inline-flex items-center gap-1.5 text-amber-200">
              <AlertTriangle className="h-3 w-3" />
              {t("cr.stale")}
            </span>
          )}
          {refreshing && (
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="h-3 w-3 animate-spin" />
            </span>
          )}
        </div>
      </div>
    </section>
  );
}