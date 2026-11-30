import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Landmark } from "lucide-react";
import { listBankRequests } from "@/lib/bank-fns";
import { useI18n } from "@/lib/i18n";
import { countryName } from "@/lib/countries";
import { Card, CardHeader, EmptyState, PageHeader, btn, formatDate } from "@/components/dash/primitives";
import { BankReviewDialog } from "@/components/dash/admin/BankReviewDialog";
import { cn } from "@/lib/utils";

const TONE = {
  searching: "border-amber-200 bg-amber-50 text-amber-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  declined: "border-red-200 bg-red-50 text-red-700",
};

export const Route = createFileRoute("/_authed/admin/bank-requests")({
  head: () => ({ meta: [{ title: "Bank requests — IBID-CORP" }] }),
  component: BankRequestsPage,
});

function BankRequestsPage() {
  const { t, language } = useI18n();
  const fetchRequests = useServerFn(listBankRequests);
  const [active, setActive] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["bank-requests", "all"],
    queryFn: () => fetchRequests({ data: {} }),
  });

  const items = data?.items || [];

  return (
    <div>
      <PageHeader eyebrow={t("dash.staffArea")} title={t("bk.adminTitle")} subtitle={t("bk.adminSubtitle")} />

      <Card>
        <CardHeader title={t("bk.adminTitle")} subtitle={`${items.length}`} />
        {isLoading && <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.loading")}</p>}
        {isError && (
          <p className="px-5 py-6 text-[11.5px] text-dash-red">
            {t("dash.error")}{" "}
            <button type="button" onClick={() => refetch()} className={btn.quiet}>
              {t("dash.retry")}
            </button>
          </p>
        )}
        {!isLoading && !isError && items.length === 0 && (
          <EmptyState icon={Landmark} title={t("bk.empty")} body={t("bk.emptyBody")} />
        )}

        <ul className="divide-y divide-dash-line">
          {items.map((row) => {
            const status = row.status || "searching";
            return (
              <li key={row.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium text-navy">
                    {status === "approved" && row.bank_name ? row.bank_name : t("bk.searchingBank")}
                  </p>
                  <p className="truncate text-[10.5px] text-navy/45">
                    {[
                      row.client_name || row.client_email,
                      row.country ? countryName(row.country, language) : "",
                      row.balance_range ? t(`bk.range_${row.balance_range}`) : "",
                      row.created_date ? formatDate(row.created_date) : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center rounded-[2px] border px-1.5 py-[2px] text-[9.5px] font-medium uppercase tracking-[0.08em]",
                    TONE[status] || TONE.searching,
                  )}
                >
                  {t(`bk.status_${status}`)}
                </span>
                <button type="button" onClick={() => setActive(row)} className={btn.small}>
                  {t("bk.review")}
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      <BankReviewDialog
        key={active?.id || "none"}
        request={active}
        open={Boolean(active)}
        onOpenChange={(next) => !next && setActive(null)}
      />
    </div>
  );
}