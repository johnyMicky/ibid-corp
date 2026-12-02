import { useState } from "react";
import { ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { fiat } from "@/lib/crypto-assets";
import { actionCounts, caseTotals, companiesOf, periodOf } from "@/lib/case-totals";
import { cn } from "@/lib/utils";
import { btn, formatDate } from "../primitives";
import { AssetIcon } from "./AssetIcon";
import { VerificationBadge } from "./badges";

const dayLabel = (value) => (value ? formatDate(value) : "—");

const Figure = ({ label, value, tone, onEdit }) => {
  const body = (
    <>
      <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">{label}</p>
      <p className={cn("mt-0.5 text-[11.5px] font-medium tabular-nums", tone || "text-navy")}>{value}</p>
    </>
  );
  if (!onEdit) return <div className="rounded-[3px] border border-dash-line px-2.5 py-1.5">{body}</div>;
  return (
    <button
      type="button"
      onClick={onEdit}
      title={label}
      className="group relative rounded-[3px] border border-dash-line px-2.5 py-1.5 text-left transition hover:border-dash-red/40 hover:bg-dash-red/[0.03]"
    >
      {body}
      <Pencil className="absolute right-1.5 top-1.5 h-2.5 w-2.5 text-dash-red opacity-0 transition group-hover:opacity-70" />
    </button>
  );
};

const Inline = ({ label, value, tone }) => (
  <span className="whitespace-nowrap">
    {label} <span className={cn("font-semibold tabular-nums", tone || "text-navy")}>{value}</span>
  </span>
);

const ActionChip = ({ label, value }) => (
  <span className="inline-flex items-baseline gap-1 rounded-[2px] border border-dash-line px-1.5 py-[2px] text-[9.5px] text-navy/55">
    {label}
    <span className="font-semibold tabular-nums text-navy">{value}</span>
  </span>
);

/**
 * One row per case. The row carries the case number, its company, how many
 * records it holds and its three figures; opening it shows the actions behind
 * it, the editable figures and every record, so the agent works from one place.
 * Every case starts closed, and a record opens for editing when it is pressed.
 */
export function ClientCasesList({ cases = [], records = [], onAddRecord, onAddCase, onEditAmounts, onEditRecord, onDeleteRecord }) {
  const { t } = useI18n();
  // Every case starts closed; "none" is an explicitly closed list.
  const [openCase, setOpenCase] = useState("none");
  const active = openCase;
  const clientTotals = caseTotals(records);
  const superseded = new Set(records.map((record) => record.supersedes).filter(Boolean));

  const toggle = (id) => setOpenCase(active === id ? "none" : id);
  const addRecord = (item) => {
    setOpenCase(item.id);
    onAddRecord?.(item);
  };

  return (
    <div className="border-t border-dash-line">
      <div className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11.5px] font-semibold text-navy">{t("cr.casesTitle")}</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-navy/45">{t("cr.casesSub")}</p>
        </div>
        {onAddCase && (
          <button type="button" onClick={onAddCase} className={btn.primary}>
            <Plus className="h-3.5 w-3.5" />
            {t("cr.addCase")}
          </button>
        )}
      </div>

      {/* The client's own totals, summed from every record on the file. */}
      <div className="grid grid-cols-1 gap-2 px-4 pb-3 sm:grid-cols-3">
        <Figure label={t("cr.clientLost")} value={fiat(clientTotals.lost, "USD")} />
        <Figure
          label={t("cr.confirmedProfit")}
          value={fiat(clientTotals.confirmed, "USD")}
          tone="text-emerald-700"
        />
        <Figure
          label={t("cr.unconfirmedProfit")}
          value={fiat(clientTotals.unconfirmed, "USD")}
          tone="text-amber-700"
        />
      </div>

      {!cases.length ? (
        <p className="border-t border-dash-line px-4 py-4 text-[10.5px] text-navy/45">{t("dash.noCases")}</p>
      ) : (
        <ul className="divide-y divide-dash-line border-t border-dash-line">
          {cases.map((item) => {
            const own = records.filter((record) => record.case_id === item.id && !superseded.has(record.id));
            const totals = caseTotals(own);
            const counts = actionCounts(own);
            const companies = companiesOf(own);
            const { from, to } = periodOf(own);
            const expanded = active === item.id;
            const editAmounts = onEditAmounts ? () => onEditAmounts({ ...item, records: own }) : null;

            return (
              <li key={item.id} className={cn(expanded ? "bg-dash-bg/40" : "bg-white")}>
                <div className="flex items-center gap-2 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => toggle(item.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <ChevronDown
                      className={cn("h-3.5 w-3.5 shrink-0 text-navy/40 transition", expanded && "rotate-180")}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11.5px] font-semibold text-navy">
                        {item.title || item.reference}
                      </span>
                      <span className="mt-0.5 block truncate text-[9.5px] text-navy/45">
                        <span className="font-mono">{item.reference}</span> · {companies || "—"} · {own.length}{" "}
                        {t("cr.records")} · {dayLabel(from)} — {dayLabel(to)}
                      </span>
                    </span>
                    <span className="hidden shrink-0 items-baseline gap-3 text-[10px] text-navy/45 lg:flex">
                      <Inline label={t("cr.lostAmountBase")} value={fiat(totals.lost, "USD")} />
                      <Inline
                        label={t("cr.confirmedProfit")}
                        value={fiat(totals.confirmed, "USD")}
                        tone="text-emerald-700"
                      />
                      <Inline
                        label={t("cr.unconfirmedProfit")}
                        value={fiat(totals.unconfirmed, "USD")}
                        tone="text-amber-700"
                      />
                    </span>
                  </button>
                  {onAddRecord && (
                    <button type="button" onClick={() => addRecord(item)} className={btn.small}>
                      <Plus className="h-3 w-3" />
                      {t("cr.addRecord")}
                    </button>
                  )}
                </div>

                {expanded && (
                  <div className="border-t border-dash-line bg-white">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-3 py-2">
                      <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                        {t("cr.company")}
                      </span>
                      <span className="mr-2 max-w-[220px] truncate text-[11px] text-navy">{companies || "—"}</span>
                      <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                        {t("cr.actions")}
                      </span>
                      <span className="flex flex-wrap gap-1">
                        <ActionChip label={t("cr.op.buy")} value={counts.buy} />
                        <ActionChip label={t("cr.op.sell")} value={counts.sell} />
                        <ActionChip label={t("cr.t.withdrawal")} value={counts.withdraw} />
                        <ActionChip label={t("cr.op.deposit")} value={counts.deposit} />
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2 px-3 pb-2.5 sm:grid-cols-3">
                      <Figure
                        label={t("cr.lostAmountBase")}
                        value={fiat(totals.lost, "USD")}
                        onEdit={editAmounts}
                      />
                      <Figure
                        label={t("cr.confirmedProfit")}
                        value={fiat(totals.confirmed, "USD")}
                        tone="text-emerald-700"
                        onEdit={editAmounts}
                      />
                      <Figure
                        label={t("cr.unconfirmedProfit")}
                        value={fiat(totals.unconfirmed, "USD")}
                        tone="text-amber-700"
                        onEdit={editAmounts}
                      />
                    </div>

                    {own.length ? (
                      <ul className="divide-y divide-dash-line border-t border-dash-line">
                        {own.map((record) => (
                          <li key={record.id} className="flex items-center">
                            <button
                              type="button"
                              onClick={() => onEditRecord?.(record)}
                              title={t("cr.editRecord")}
                              className="group flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left transition hover:bg-dash-bg/60"
                            >
                              <AssetIcon asset={record.asset} size={20} />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[11px] text-navy">
                                  <span className="font-mono">{record.public_id}</span> ·{" "}
                                  {t(`cr.t.${record.record_type || "research"}`)}
                                </span>
                                <span className="block text-[9.5px] text-navy/40">
                                  {dayLabel(record.transaction_date)}
                                </span>
                              </span>
                              <span className="shrink-0 text-[11px] tabular-nums text-navy">
                                {fiat(record.lost_amount, "USD")}
                              </span>
                              <VerificationBadge value={record.verification_status} />
                              <Pencil className="h-3 w-3 shrink-0 text-dash-red/60 transition group-hover:text-dash-red" />
                            </button>
                            {onDeleteRecord && (
                              <button type="button" className={`${btn.ghost} mr-2`}
                                onClick={() => onDeleteRecord(record)} aria-label={t("dash.delete")} title={t("dash.delete")}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="border-t border-dash-line px-3 py-3 text-[10.5px] text-navy/45">
                        {t("cr.noRecords")}
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}