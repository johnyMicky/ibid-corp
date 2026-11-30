import { useI18n } from "@/lib/i18n";
import { DemoBadge, EmptyState, StatusBadge, formatDate, money } from "./primitives";
import { FileText, Search } from "lucide-react";

export function FindingsList({ findings, showVisibility }) {
  const { t } = useI18n();
  if (!findings?.length) {
    return <EmptyState icon={Search} title={t("dash.noFindings")} body={t("c.findingsBody")} />;
  }
  return (
    <ul className="divide-y divide-dash-line">
      {findings.map((finding) => (
        <li key={finding.id} className="px-5 py-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-navy">
                {finding.title}
                {finding.is_demo && <DemoBadge />}
              </p>
              <p className="mt-1 max-w-[640px] text-[11.5px] leading-relaxed text-navy/55">{finding.summary}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <StatusBadge namespace="find" value={finding.category} />
              {finding.amount ? (
                <span className="text-[11.5px] tabular-nums text-navy/70">
                  {money(finding.amount, finding.currency || "EUR")}
                </span>
              ) : null}
            </div>
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-navy/40">
            <span>
              {t("dash.evidence")}:{" "}
              {finding.evidence_document_ids?.length
                ? `${finding.evidence_document_ids.length}`
                : t("dash.noEvidence")}
            </span>
            {finding.verified_by && (
              <span>
                {finding.verified_by} · {formatDate(finding.verified_date)}
              </span>
            )}
            {showVisibility && (
              <span className={finding.client_visible === false ? "text-dash-red" : ""}>
                {finding.client_visible === false ? t("dash.internalOnly") : t("dash.clientVisible")}
              </span>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function TransactionsTable({ transactions, showCase, footer }) {
  const { t } = useI18n();
  if (!transactions?.length) {
    return <EmptyState icon={FileText} title={t("dash.noTransactions")} body={t("c.tracingBody")} />;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] border-collapse text-left">
        <thead>
          <tr>
            {[
              t("dash.reference"),
              ...(showCase ? [t("dash.cases")] : []),
              t("dash.counterparty"),
              t("dash.reportedAmount"),
              t("dash.documentedAmount"),
              t("dash.verifiedAmount"),
              t("dash.confirmedRecovery"),
              t("dash.status"),
            ].map((header) => (
              <th
                key={header}
                className="border-b border-dash-line px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-navy/35"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {transactions.map((row) => (
            <tr key={row.id} className="border-b border-dash-line last:border-b-0">
              <td className="px-4 py-3">
                <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-navy">
                  {row.reference}
                  {row.is_demo && <DemoBadge />}
                </p>
                <p className="text-[10px] text-navy/40">{formatDate(row.transaction_date || row.created_date)}</p>
              </td>
              {showCase && <td className="px-4 py-3 text-[11px] text-navy/60">{row.case_reference}</td>}
              <td className="px-4 py-3 text-[11px] text-navy/60">{row.counterparty || "—"}</td>
              <td className="px-4 py-3 text-[11px] tabular-nums text-navy/70">
                {money(row.reported_amount, row.currency)}
              </td>
              <td className="px-4 py-3 text-[11px] tabular-nums text-navy/70">
                {money(row.documented_amount, row.currency)}
              </td>
              <td className="px-4 py-3 text-[11px] tabular-nums text-navy/70">
                {money(row.verified_amount, row.currency)}
              </td>
              <td className="px-4 py-3 text-[11px] tabular-nums text-navy/70">
                {money(row.confirmed_recovery_amount, row.currency)}
              </td>
              <td className="px-4 py-3">
                <StatusBadge namespace="find" value={row.verification_status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {footer}
    </div>
  );
}