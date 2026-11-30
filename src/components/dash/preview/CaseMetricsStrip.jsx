import { Card, StatusBadge, formatDate } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { Pill } from "@/components/dash/banking/Pill";

const RISK_TONE = { high: "red", medium: "amber", low: "green", no_risk: "slate" };
const RISK_LABEL = { high: "bk.riskHigh", medium: "bk.riskMedium", low: "bk.riskLow", no_risk: "bk.riskNoRisk" };

/** The case the file is currently being worked on, as a single metrics strip. */
export function CaseMetricsStrip({ record, profile }) {
  const { t } = useI18n();
  const risk = record?.risk_level || "no_risk";

  const cells = [
    {
      label: t("bk.caseId"),
      node: <span className="font-mono text-[12px] text-navy">{record?.reference || "—"}</span>,
    },
    {
      label: t("bk.status"),
      node: <StatusBadge namespace="case" value={record?.status} />,
    },
    {
      label: t("bk.risk"),
      node: <Pill tone={RISK_TONE[risk] || "slate"}>{t(RISK_LABEL[risk] || "bk.riskNoRisk")}</Pill>,
    },
    {
      label: t("bk.caseType"),
      node: (
        <span className="block truncate text-[12px] text-navy">{record?.platform || record?.title || "—"}</span>
      ),
    },
    {
      label: t("bk.caseOpened"),
      node: (
        <span className="text-[12px] text-navy">{formatDate(record?.opened_date || record?.created_date) || "—"}</span>
      ),
    },
    {
      label: t("bk.clientStatus"),
      node: <StatusBadge namespace="acct" value={profile?.status || "active"} />,
    },
  ];

  return (
    <Card className="overflow-hidden">
      <dl className="grid grid-cols-2 gap-px bg-dash-line sm:grid-cols-3 xl:grid-cols-6">
        {cells.map((cell) => (
          <div key={cell.label} className="bg-white px-4 py-3">
            <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">{cell.label}</dt>
            <dd className="mt-1 min-w-0">{cell.node}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}