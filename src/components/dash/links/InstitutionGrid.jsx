import { Check, ExternalLink } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { loginUrl } from "@/lib/institution-login";
import { InstitutionMark } from "@/components/dash/banking/InstitutionMark";
import { formatDate, money } from "../primitives";

const linkItClass =
  "inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[3px] bg-emerald-600 px-2.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700";

const whitelistOnClass =
  "inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[3px] bg-blue-600 px-2.5 text-[11px] font-semibold text-white transition hover:bg-blue-700 disabled:opacity-70";

const whitelistLockedClass =
  "inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[3px] border border-dash-line bg-navy/5 px-2.5 text-[11px] font-semibold text-navy/35";

/**
 * One institution card: authorise the link at the institution itself, and
 * whitelist the account once the desk has unlocked that.
 */
export function InstitutionGrid({ items, linked, onLink, onUnlink, onWhitelist, busy, readOnly = false }) {
  const { t } = useI18n();

  if (!items.length) {
    return <p className="px-2 py-8 text-center text-[11.5px] text-navy/45">{t("lk.none")}</p>;
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => {
        const record = linked.get(item.name);
        const unlocked = Boolean(record?.whitelist_unlocked);
        const whitelisted = Boolean(record?.whitelisted);

        return (
          <div key={item.name} className="flex flex-col rounded-[4px] border border-dash-line bg-white p-4">
            <div className="flex items-start gap-2.5">
              <InstitutionMark name={item.name} size={26} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-semibold text-navy">{item.name}</p>
                <p className="mt-0.5 truncate text-[9.5px] uppercase tracking-[0.1em] text-navy/40">
                  {item.region || item.note || ""}
                </p>
              </div>
              {record && (
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="inline-flex items-center rounded-[2px] border border-emerald-200 bg-emerald-50 px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.08em] text-emerald-700">
                    {t("lk.linked")}
                  </span>
                  {whitelisted && (
                    <span className="inline-flex items-center gap-0.5 rounded-[2px] border border-blue-200 bg-blue-50 px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.08em] text-blue-700">
                      <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      {t("lk.whitelisted")}
                    </span>
                  )}
                </span>
              )}
            </div>

            {record && (
              <div className="mt-3 space-y-1.5 border-t border-dash-line pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                    {t("lk.balance")}
                  </span>
                  <span className="text-[12px] tabular-nums text-navy">
                    {record.balance ? money(record.balance, record.currency || "GBP") : "—"}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                    {t("lk.reference")}
                  </span>
                  <span className="font-mono text-[10.5px] text-navy/60">{record.reference || "—"}</span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                    {t("lk.linkedOn")}
                  </span>
                  <span className="text-[10.5px] text-navy/60">{formatDate(record.linked_at || record.created_date)}</span>
                </div>
                {whitelisted && (
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                      {t("lk.whitelistedOn")}
                    </span>
                    <span className="text-[10.5px] text-navy/60">{formatDate(record.whitelisted_at) || "—"}</span>
                  </div>
                )}
                {!readOnly && (
                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onUnlink(record)}
                      className="inline-flex text-[10.5px] font-medium text-dash-red hover:underline disabled:opacity-50"
                    >
                      {t("lk.unlink")}
                    </button>
                  </div>
                )}
              </div>
            )}

            {!whitelisted && (
              <div className="mt-auto flex items-center gap-2 pt-3">
                {!record && (
                  <a
                    href={loginUrl(item.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={readOnly ? undefined : () => onLink(item)}
                    className={linkItClass}
                  >
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    {t("lk.linkIt")}
                  </a>
                )}

                {unlocked && !readOnly ? (
                  <button type="button" disabled={busy} onClick={() => onWhitelist(record)} className={whitelistOnClass}>
                    {t("lk.whitelist")}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    title={t("lk.whitelistLocked")}
                    className={whitelistLockedClass}
                  >
                    {t("lk.whitelist")}
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}