import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus } from "lucide-react";
import { DEMO_CASE_ID, getMarketRates, listCryptoRecords } from "@/lib/crypto-fns";
import { listCases } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import { useRefreshRates } from "@/hooks/useRefreshRates";
import { Card, CardHeader, ErrorState, Loading, PageHeader, btn } from "@/components/dash/primitives";
import { ValuationCalculator } from "@/components/dash/crypto/ValuationCalculator";
import { CryptoRecordsTable } from "@/components/dash/crypto/CryptoRecordsTable";
import { CryptoRecordForm } from "@/components/dash/crypto/CryptoRecordForm";

export const Route = createFileRoute("/_authed/admin/valuation")({
  head: () => ({ meta: [{ title: "Cryptocurrency valuation — IBID-CORP" }] }),
  component: ValuationPage,
});

function ValuationPage() {
  const { t } = useI18n();
  const fetchRates = useServerFn(getMarketRates);
  const fetchRecords = useServerFn(listCryptoRecords);
  const fetchCases = useServerFn(listCases);

  const [open, setOpen] = useState(false);

  const rates = useQuery({
    queryKey: ["market-rates"],
    queryFn: () => fetchRates({ data: {} }),
    refetchInterval: 60000,
    staleTime: 30000,
  });
  const { refresh: refreshRates } = useRefreshRates();

  const records = useQuery({
    queryKey: ["crypto-records", "all"],
    queryFn: () => fetchRecords({ data: {} }),
  });

  const cases = useQuery({
    queryKey: ["cases", "valuation-options"],
    queryFn: () => fetchCases({ data: { page: 1, pageSize: 100 } }),
  });

  const research = (records.data || []).filter((record) => record.case_id !== DEMO_CASE_ID);

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.staffArea")}
        title={t("val.title")}
        subtitle={t("val.subtitle")}
        actions={
          <Link to="/admin/crypto-history" className={btn.ghost}>
            {t("cr.researchHistoryNav")}
          </Link>
        }
      />

      <div className="grid gap-4">
        <ValuationCalculator
          rates={rates.data}
          onRefresh={() => rates.refetch()}
          refreshing={rates.isFetching}
        />

        <Card>
          <CardHeader
            title={t("val.records")}
            subtitle={`${research.length}`}
            action={
              <button type="button" onClick={() => setOpen(true)} className={btn.primary}>
                <Plus className="h-3.5 w-3.5" />
                {t("val.newRecord")}
              </button>
            }
          />

          {records.isLoading && <Loading rows={3} />}
          {records.isError && <ErrorState onRetry={() => records.refetch()} />}
          {records.data && <CryptoRecordsTable records={research} rates={rates.data} readOnly />}
          <p className="border-t border-dash-line px-5 py-3 text-[10px] leading-relaxed text-navy/40">
            {t("val.disclaimer")}
          </p>
        </Card>
      </div>

      <CryptoRecordForm
        open={open}
        onOpenChange={setOpen}
        cases={cases.data?.items || []}
        rates={rates.data}
        onRefreshRates={refreshRates}
      />
    </div>
  );
}