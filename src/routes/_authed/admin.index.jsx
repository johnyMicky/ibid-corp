import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ClipboardList,
  FileCheck,
  FileClock,
  Inbox,
  MessageSquare,
  Users,
} from "lucide-react";
import { getAdminStats } from "@/lib/admin-fns";
import { useI18n } from "@/lib/i18n";
import {
  ActivityFeed,
  Card,
  CardHeader,
  ErrorState,
  Loading,
  PageHeader,
  StatCard,
  btn,
} from "@/components/dash/primitives";
import { EnquiryChart, StatusChart } from "@/components/dash/charts";

const RANGES = [7, 30, 90, 365];

export const Route = createFileRoute("/_authed/admin/")({
  head: () => ({ meta: [{ title: "Administration — IBID-CORP" }] }),
  component: AdminOverview,
});

function AdminOverview() {
  const { t } = useI18n();
  const fetchStats = useServerFn(getAdminStats);
  const [days, setDays] = useState(30);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-stats", days],
    queryFn: () => fetchStats({ data: { days } }),
  });

  const stats = data?.stats;

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.staffArea")}
        title={t("dash.overview")}
        subtitle={t("a.subtitle")}
        actions={
          <div className="flex flex-wrap gap-1.5">
            {RANGES.map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setDays(range)}
                className={
                  days === range
                    ? "inline-flex h-8 items-center rounded-[3px] bg-dash-navy px-2.5 text-[11px] font-medium text-white"
                    : "inline-flex h-8 items-center rounded-[3px] border border-dash-line bg-white px-2.5 text-[11px] text-navy/60 hover:text-navy"
                }
              >
                {t(`dash.last${range === 365 ? 365 : range}`)}
              </button>
            ))}
          </div>
        }
      />

      {isLoading && <Loading rows={5} />}
      {isError && (
        <Card>
          <ErrorState onRetry={() => refetch()} />
        </Card>
      )}

      {!isLoading && !isError && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label={t("dash.totalClients")} value={stats.totalClients} icon={Users} />
            <StatCard label={t("dash.newEnquiries")} value={stats.newEnquiries} icon={Inbox} hint={t("dash.last30")} />
            <StatCard label={t("dash.activeCases")} value={stats.activeCases} icon={ClipboardList} />
            <StatCard label={t("dash.completedReports")} value={stats.completedReports} icon={FileCheck} />
            <StatCard label={t("dash.awaitingDocs")} value={stats.awaitingDocuments} icon={FileClock} />
            <StatCard label={t("dash.unreadMessages")} value={stats.unreadMessages} icon={MessageSquare} />
          </div>

          {data.isStaffOnly && (
            <p className="mt-3 rounded-[3px] border border-dashed border-dash-line bg-white px-4 py-2.5 text-[10.5px] text-navy/45">
              {t("dash.role")}: {t("role.agent")} · {t("dash.showing", { count: stats.activeCases })}
            </p>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader title={t("dash.casesByStatus")} />
              <StatusChart data={data.statusCounts} />
            </Card>
            <Card>
              <CardHeader title={t("dash.enquiriesOverTime")} />
              <EnquiryChart data={data.series} />
            </Card>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader
                title={t("dash.recentActivity")}
                action={
                  <Link to="/admin/audit" className={btn.quiet}>
                    {t("dash.viewAll")}
                  </Link>
                }
              />
              <ActivityFeed items={data.recent} emptyLabel={t("dash.noActivity")} />
            </Card>
            <Card className="h-fit">
              <CardHeader title={t("dash.actions")} />
              <div className="space-y-2 p-4">
                <Link to="/admin/enquiries" className={`${btn.ghost} w-full justify-start`}>
                  {t("dash.enquiries")}
                </Link>
                <Link to="/admin/clients" className={`${btn.ghost} w-full justify-start`}>
                  {t("dash.clients")}
                </Link>
                <Link to="/admin/cases" className={`${btn.ghost} w-full justify-start`}>
                  {t("dash.cases")}
                </Link>
                <Link to="/admin/cms" className={`${btn.ghost} w-full justify-start`}>
                  {t("dash.cms")}
                </Link>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}