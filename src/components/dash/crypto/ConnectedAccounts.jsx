import { useI18n } from "@/lib/i18n";
import { InstitutionMark } from "../banking/InstitutionMark";

/**
 * The banks, exchanges and wallets picked on the record, listed as the accounts
 * they were taken from, so the desk sees what the entry is connected to.
 */
export function ConnectedAccounts({ items = [] }) {
  const { t } = useI18n();
  if (!items.length) return null;

  return (
    <div className="overflow-hidden rounded-[3px] border border-dash-line">
      <div className="flex items-center justify-between border-b border-dash-line bg-dash-bg/60 px-3 py-1.5">
        <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-navy/45">
          {t("cr.connectedAccounts")}
        </p>
        <p className="text-[9.5px] tabular-nums text-navy/40">{items.length}</p>
      </div>
      <ul className="divide-y divide-dash-line">
        {items.map((item) => (
          <li key={`${item.kind}-${item.name}`} className="flex items-center gap-2 px-3 py-1.5">
            <InstitutionMark name={item.name} size={20} />
            <span className="min-w-0 flex-1 truncate text-[11.5px] text-navy">{item.name}</span>
            <span className="text-[9px] font-medium uppercase tracking-[0.08em] text-navy/40">
              {t(`cr.acct.${item.kind}`)}
            </span>
            <span className="rounded-[2px] border border-emerald-200 bg-emerald-50 px-1.5 py-[1px] text-[9px] font-medium uppercase tracking-[0.08em] text-emerald-700">
              {t("cr.connected")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}