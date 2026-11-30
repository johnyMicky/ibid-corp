import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, FolderOpen } from "lucide-react";
import { listCases } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import { DemoBadge, PageHeader, ProgressBar, StatusBadge, formatDate } from "@/components/dash/primitives";
import { FilterSelect, Pagination, TableShell, Toolbar } from "@/components/dash/table";

const STATUSES = [
  "new",
  "assessment",
  "awaiting_documents",
  "document_review",
  "investigation",
  "tracing",
  "report_preparation",
  "completed",
  "closed",
];

export const Route = createFileRoute("/_authed/portal/cases/")({
  head: () => ({ meta: [{ title: "My cases — IBID-CORP" }] }),
  component: MyCases,
});

function MyCases() {
  const { t } = useI18n();
  const fetchCases = useServerFn(listCases);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["cases", q, status, page],
    queryFn: () => fetchCases({ data: { q, status, page } }),
  });

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("dash.myCases")} subtitle={t("c.subtitle")} />

      <div className="mb-3 rounded-[4px] border border-dash-line bg-white">
        <Toolbar search={q} onSearch={(value) => { setQ(value); setPage(1); }} placeholder={t("dash.search")}>
          <FilterSelect
            value={status}
            onChange={(value) => { setStatus(value); setPage(1); }}
            allLabel={t("dash.allStatuses")}
            options={STATUSES.map((item) => ({ value: item, label: t(`st.case.${item}`) }))}
          />
        </Toolbar>
      </div>

      <TableShell
        headers={[
          t("dash.reference"),
          t("dash.status"),
          t("dash.progress"),
          t("dash.agent"),
          t("dash.lastUpdate"),
          "",
        ]}
        loading={isLoading}
        isEmpty={!isLoading && (isError || data?.items?.length === 0)}
        empty={t("dash.noCases")}
        footer={<Pagination page={data?.page || 1} total={data?.total || 1} onPage={setPage} />}
      >
        {data?.items?.map((record) => (
          <tr key={record.id} className="border-b border-dash-line last:border-b-0 hover:bg-dash-bg/60">
            <td className="px-4 py-3">
              <Link
                to="/portal/cases/$caseId"
                params={{ caseId: record.id }}
                className="flex items-center gap-2 text-[12px] font-medium text-navy hover:text-dash-red"
              >
                <FolderOpen className="h-3.5 w-3.5 text-navy/30" />
                <span className="min-w-0">
                  <span className="block truncate">{record.reference}</span>
                  <span className="block truncate text-[10.5px] font-normal text-navy/45">
                    {record.title || record.platform}
                  </span>
                </span>
                {record.is_demo && <DemoBadge />}
              </Link>
            </td>
            <td className="px-4 py-3">
              <StatusBadge namespace="case" value={record.status} />
            </td>
            <td className="px-4 py-3">
              <div className="w-[110px]">
                <ProgressBar value={record.progress} />
                <span className="mt-1 block text-[9.5px] tabular-nums text-navy/40">{record.progress ?? 0}%</span>
              </div>
            </td>
            <td className="px-4 py-3 text-[11px] text-navy/60">{record.agent || "—"}</td>
            <td className="px-4 py-3 text-[10.5px] text-navy/45">
              {formatDate(record.updated_date || record.created_date)}
            </td>
            <td className="px-4 py-3 text-right">
              <ChevronRight className="ml-auto h-3.5 w-3.5 text-navy/25" />
            </td>
          </tr>
        ))}
      </TableShell>
    </div>
  );
}