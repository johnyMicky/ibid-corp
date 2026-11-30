import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listTransactions } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, ErrorState, Loading, PageHeader, StatCard } from "@/components/dash/primitives";
import { TransactionsTable } from "@/components/dash/records";

export const Route = createFileRoute("/_authed/portal/tracing")({
  head: () => ({ meta: [{ title: "Transaction tracing — IBID-CORP" }] }),
  component: TracingPage,
});

function TracingPage() {
  const { t } = useI18n();
  const fetchTransactions = useServerFn(listTransactions);
  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => fetchTransactions({ data: {} }),
  });

  const sum = (field) => data.reduce((total, row) => total + (Number(row[field]) || 0), 0);

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("dash.tracing")} subtitle={t("c.tracingBody")} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("dash.reportedAmount")} value={sum("reported_amount").toLocaleString("en-GB")} />
        <StatCard label={t("dash.documentedAmount")} value={sum("documented_amount").toLocaleString("en-GB")} />
        <StatCard label={t("dash.verifiedAmount")} value={sum("verified_amount").toLocaleString("en-GB")} />
        <StatCard label={t("dash.confirmedRecovery")} value={sum("confirmed_recovery_amount").toLocaleString("en-GB")} />
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader title={t("dash.tracing")} subtitle={t("dash.findingsDisclaimer")} />
          {isLoading && <Loading rows={4} />}
          {isError && <ErrorState onRetry={() => refetch()} />}
          {!isLoading && !isError && <TransactionsTable transactions={data} showCase />}
        </Card>
      </div>
    </div>
  );
}