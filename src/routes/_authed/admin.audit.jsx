import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listAuditLogs } from "@/lib/admin-fns";
import { useI18n } from "@/lib/i18n";
import { DemoBadge, PageHeader, formatDateTime } from "@/components/dash/primitives";
import { FilterSelect, Pagination, TableShell, Toolbar } from "@/components/dash/table";

export const Route = createFileRoute("/_authed/admin/audit")({
  head: () => ({ meta: [{ title: "Audit logs — IBID-CORP" }] }),
  component: AuditPage,
});

function AuditPage() {
  const { t } = useI18n();
  const fetchLogs = useServerFn(listAuditLogs);
  const [q, setQ] = useState("");
  const [days, setDays] = useState("0");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["audit", q, days, page],
    queryFn: () => fetchLogs({ data: { q, days: Number(days), page } }),
  });

  return (
    <div>
      <PageHeader eyebrow={t("dash.staffArea")} title={t("dash.audit")} subtitle={t("dash.auditTrail")} />

      <TableShell
        headers={[t("dash.time"), t("dash.actor"), t("dash.status"), t("dash.detail"), t("dash.client")]}
        loading={isLoading}
        isEmpty={!isLoading && (isError || data?.items?.length === 0)}
        empty={t("dash.noAudit")}
        footer={<Pagination page={data?.page || 1} total={data?.total || 1} onPage={setPage} />}
      >
        {data?.items?.map((entry) => (
          <tr key={entry.id} className="border-b border-dash-line last:border-b-0">
            <td className="whitespace-nowrap px-4 py-3 text-[10.5px] text-navy/45">{formatDateTime(entry.created_date)}</td>
            <td className="px-4 py-3">
              <p className="text-[11.5px] text-navy">{entry.actor_email}</p>
              <p className="text-[9.5px] uppercase tracking-[0.08em] text-navy/35">{entry.actor_role}</p>
            </td>
            <td className="px-4 py-3">
              <span className="rounded-[2px] bg-navy/5 px-1.5 py-[2px] text-[9.5px] font-medium text-navy/60">
                {entry.action}
              </span>
              {entry.is_demo && <span className="ml-1"><DemoBadge /></span>}
            </td>
            <td className="px-4 py-3 text-[11px] text-navy/60">{entry.detail}</td>
            <td className="px-4 py-3 text-[10.5px] text-navy/45">{entry.client_email || "—"}</td>
          </tr>
        ))}
      </TableShell>

      <div className="mt-3">
        <div className="rounded-[4px] border border-dash-line bg-white">
          <Toolbar search={q} onSearch={(value) => { setQ(value); setPage(1); }}>
            <FilterSelect
              value={days}
              onChange={(value) => { setDays(value); setPage(1); }}
              allLabel={t("dash.allTime")}
              options={[
                { value: "7", label: t("dash.last7") },
                { value: "30", label: t("dash.last30") },
                { value: "90", label: t("dash.last90") },
              ]}
            />
          </Toolbar>
        </div>
      </div>
    </div>
  );
}