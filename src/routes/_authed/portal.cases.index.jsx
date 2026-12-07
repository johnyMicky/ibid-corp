import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getCaseLedger } from "@/lib/crypto-fns";
import { useI18n } from "@/lib/i18n";
import { Card, ErrorState, Loading, PageHeader } from "@/components/dash/primitives";
import { FilterSelect, Toolbar } from "@/components/dash/table";
import { ClientCaseLedger } from "@/components/dash/crypto/ClientCaseLedger";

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
  const fetchLedger = useServerFn(getCaseLedger);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["case-ledger"],
    queryFn: () => fetchLedger({ data: {} }),
  });

  const needle = q.trim().toLowerCase();
  const cases = (data?.cases || []).filter((item) => {
    if (status && item.status !== status) return false;
    if (!needle) return true;
    return [item.title, item.reference]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(needle));
  });

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("dash.myCases")} subtitle={t("c.subtitle")} />

      {isLoading && <Loading rows={4} />}
      {isError && (
        <Card>
          <ErrorState onRetry={() => refetch()} />
        </Card>
      )}

      {data && (
        <div className="space-y-4">
          <div className="rounded-[4px] border border-dash-line bg-white">
            <Toolbar search={q} onSearch={setQ} placeholder={t("dash.search")}>
              <FilterSelect
                value={status}
                onChange={setStatus}
                allLabel={t("dash.allStatuses")}
                options={STATUSES.map((item) => ({ value: item, label: t(`st.case.${item}`) }))}
              />
            </Toolbar>
          </div>

          <ClientCaseLedger ledger={{ ...data, cases }} />
        </div>
      )}
    </div>
  );
}