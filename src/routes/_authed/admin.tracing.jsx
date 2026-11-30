import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listCases, listDocuments, listTransactions } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, ErrorState, Loading, PageHeader, Select, StatCard } from "@/components/dash/primitives";
import { TransactionsPanel } from "@/components/dash/admin/TransactionsPanel";
import { TransactionsTable } from "@/components/dash/records";

export const Route = createFileRoute("/_authed/admin/tracing")({
  head: () => ({ meta: [{ title: "Transaction tracing — IBID-CORP" }] }),
  component: AdminTracing,
});

function AdminTracing() {
  const { t } = useI18n();
  const fetchCases = useServerFn(listCases);
  const fetchTransactions = useServerFn(listTransactions);
  const fetchDocuments = useServerFn(listDocuments);
  const [caseId, setCaseId] = useState("");

  const cases = useQuery({
    queryKey: ["cases", "all"],
    queryFn: () => fetchCases({ data: { page: 1, pageSize: 200 } }),
  });
  const all = useQuery({ queryKey: ["transactions"], queryFn: () => fetchTransactions({ data: {} }) });
  const documents = useQuery({
    queryKey: ["documents", caseId],
    queryFn: () => fetchDocuments({ data: caseId ? { caseId } : {} }),
  });

  const active = caseId || cases.data?.items?.[0]?.id || "";
  const activeCase = cases.data?.items?.find((item) => item.id === active);
  const rows = active ? (all.data || []).filter((row) => row.case_id === active) : [];

  const sum = (field) => (all.data || []).reduce((total, row) => total + (Number(row[field]) || 0), 0);

  return (
    <div>
      <PageHeader eyebrow={t("dash.staffArea")} title={t("dash.tracing")} subtitle={t("c.tracingBody")} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("dash.reportedAmount")} value={sum("reported_amount").toLocaleString("en-GB")} />
        <StatCard label={t("dash.documentedAmount")} value={sum("documented_amount").toLocaleString("en-GB")} />
        <StatCard label={t("dash.verifiedAmount")} value={sum("verified_amount").toLocaleString("en-GB")} />
        <StatCard label={t("dash.confirmedRecovery")} value={sum("confirmed_recovery_amount").toLocaleString("en-GB")} />
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader title={t("dash.tracing")} subtitle={t("dash.findingsDisclaimer")} />
          {all.isLoading && (
            <div className="p-5">
              <Loading rows={4} />
            </div>
          )}
          {all.isError && <ErrorState onRetry={() => all.refetch()} />}
          {!all.isLoading && !all.isError && <TransactionsTable transactions={all.data || []} showCase />}
        </Card>
      </div>

      <div className="mt-4 space-y-3">
        <Card className="p-4">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
            {t("dash.selectCase")}
          </label>
          <Select
            value={active}
            onChange={(event) => setCaseId(event.target.value)}
            className="mt-1.5 max-w-[380px]"
          >
            {(cases.data?.items || []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.reference} · {item.title || item.platform}
              </option>
            ))}
          </Select>
        </Card>

        {active && activeCase && (
          <TransactionsPanel
            key={active}
            caseId={active}
            transactions={rows}
            documents={documents.data || []}
          />
        )}
      </div>
    </div>
  );
}