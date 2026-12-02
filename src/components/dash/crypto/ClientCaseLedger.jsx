import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, FolderOpen } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { fiat } from "@/lib/crypto-assets";
import { caseTotals, periodOf } from "@/lib/case-totals";
import { cn } from "@/lib/utils";
import { Card, CardHeader, StatusBadge, formatDate } from "../primitives";
import { AssetIcon } from "./AssetIcon";
import { VerificationBadge } from "./badges";

const dayLabel = (value) => (value ? formatDate(value) : "—");

const Total = ({ label, value, tone, hint }) => (
  <div className={cn("rounded-[3px] border px-4 py-3", tone)}>
    <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/45">{label}</p>
    <p className="mt-1 font-heading text-[22px] leading-none tabular-nums text-navy">{value}</p>
    {hint && <p className="mt-1 text-[9.5px] text-navy/40">{hint}</p>}
  </div>
);

/** The client's own view: the money on the file, case by case, with its records. */
export function ClientCaseLedger({ ledger }) {
  const { t } = useI18n();
  const [openCase, setOpenCase] = useState("");
  const cases = ledger?.cases || [];
  const totals = ledger?.totals || caseTotals([]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <Total
          label={t("cr.clientLost")}
          value={fiat(totals.lost, "USD")}
          tone="border-dash-line bg-white"
          hint={`${totals.count} ${t("cr.records")}`}
        />
        <Total
          label={t("ac.totalTargetAmount")}
          value={fiat(totals.target, "USD")}
          tone="border-dash-line bg-white"
        />
        <Total
          label={t("ac.totalConfirmedBalance")}
          value={fiat(totals.confirmed, "USD")}
          tone="border-emerald-200 bg-emerald-50/60"
        />
        <Total
          label={t("ac.totalUnconfirmed")}
          value={fiat(totals.unconfirmed, "USD")}
          tone="border-amber-200 bg-amber-50/60"
        />
      </div>

      <Card>
        <CardHeader title={t("cr.caseBalances")} subtitle={t("cr.caseBalancesSub")} />

        {!cases.length ? (
          <div className="px-5 py-8 text-center">
            <FolderOpen className="mx-auto h-5 w-5 text-navy/25" />
            <p className="mt-2 text-[11.5px] text-navy/45">{t("dash.noCases")}</p>
          </div>
        ) : (
          <ul className="space-y-2 p-4">
            {cases.map((item) => {
              const own = item.records || [];
              const caseFigures = item.totals || caseTotals(own);
              const { from, to } = item.period || periodOf(own);
              const expanded = openCase === item.id;

              return (
                <li key={item.id} className="rounded-[3px] border border-dash-line bg-white">
                  <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-semibold text-navy">
                        {item.title || item.reference}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-navy/45">
                        <span className="font-mono">{item.reference}</span> · {dayLabel(from)} — {dayLabel(to)} ·{" "}
                        {own.length} {t("cr.records")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge namespace="case" value={item.status} />
                      <Link
                        to="/portal/cases/$caseId"
                        params={{ caseId: item.id }}
                        className="text-[10.5px] font-medium text-dash-red hover:underline"
                      >
                        {t("cr.openCase")}
                      </Link>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 px-4 pb-3 sm:grid-cols-3">
                    <div className="rounded-[3px] border border-dash-line px-2.5 py-1.5">
                      <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                        {t("cr.lostAmountBase")}
                      </p>
                      <p className="mt-0.5 text-[11.5px] font-medium tabular-nums text-navy">
                        {fiat(caseFigures.lost, "USD")}
                      </p>
                    </div>
                    <div className="rounded-[3px] border border-emerald-200 bg-emerald-50/50 px-2.5 py-1.5">
                      <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                        {t("cr.confirmedProfit")}
                      </p>
                      <p className="mt-0.5 text-[11.5px] font-medium tabular-nums text-emerald-700">
                        {fiat(caseFigures.confirmed, "USD")}
                      </p>
                    </div>
                    <div className="rounded-[3px] border border-amber-200 bg-amber-50/50 px-2.5 py-1.5">
                      <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">
                        {t("cr.unconfirmedProfit")}
                      </p>
                      <p className="mt-0.5 text-[11.5px] font-medium tabular-nums text-amber-700">
                        {fiat(caseFigures.unconfirmed, "USD")}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenCase(expanded ? "" : item.id)}
                    className="flex w-full items-center justify-between gap-2 border-t border-dash-line px-4 py-2 text-[10.5px] font-medium text-navy/55 transition hover:bg-dash-bg/60 hover:text-navy"
                  >
                    {t("cr.caseRecords")}
                    <ChevronDown className={cn("h-3.5 w-3.5 transition", expanded && "rotate-180")} />
                  </button>

                  {expanded &&
                    (own.length ? (
                      <ul className="divide-y divide-dash-line border-t border-dash-line">
                        {own.map((record) => (
                          <li key={record.id} className="flex items-center gap-2.5 px-4 py-2.5">
                            <AssetIcon asset={record.asset} size={22} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[11.5px] text-navy">
                                {record.public_id} · {t(`cr.t.${record.record_type || "research"}`)}
                              </p>
                              <p className="text-[9.5px] text-navy/40">
                                {dayLabel(record.transaction_date)} — {dayLabel(record.transaction_end_date)}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-[11px] tabular-nums text-navy">
                                {fiat(record.lost_amount, "USD")}
                              </p>
                              {record.unconfirmed_profit > 0 && (
                                <p className="text-[9.5px] tabular-nums text-amber-700">
                                  +{fiat(record.unconfirmed_profit, "USD")}
                                </p>
                              )}
                            </div>
                            <VerificationBadge value={record.verification_status} />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="border-t border-dash-line px-4 py-3 text-[10.5px] text-navy/45">
                        {t("cr.noRecords")}
                      </p>
                    ))}
                </li>
              );
            })}
          </ul>
        )}

        <p className="border-t border-dash-line px-4 py-2.5 text-[10px] leading-relaxed text-navy/40">
          {t("cr.ledgerNote")}
        </p>
      </Card>
    </div>
  );
}