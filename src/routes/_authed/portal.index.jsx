import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, FileText, FolderOpen, MessageSquare, Search } from "lucide-react";
import { getClientOverview } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import {
  ActivityFeed,
  Card,
  CardHeader,
  DemoBadge,
  EmptyState,
  ErrorState,
  Loading,
  PageHeader,
  ProgressBar,
  StatCard,
  StatusBadge,
  btn,
  formatDate,
} from "@/components/dash/primitives";

export const Route = createFileRoute("/_authed/portal/")({
  head: () => ({ meta: [{ title: "Client dashboard — IBID-CORP" }] }),
  component: ClientOverview,
});

function ClientOverview() {
  const { t } = useI18n();
  const fetchOverview = useServerFn(getClientOverview);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["client-overview"],
    queryFn: () => fetchOverview({ data: {} }),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <PageHeader eyebrow={t("dash.clientArea")} title={t("dash.overview")} />
        <Loading rows={5} />
      </div>
    );
  }
  if (isError) {
    return (
      <Card>
        <ErrorState onRetry={() => refetch()} />
      </Card>
    );
  }

  const primary = data?.primary;

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.clientArea")}
        title={t("dash.welcome", { name: data?.actor?.name || "" })}
        subtitle={t("c.subtitle")}
        actions={
          <Link to="/portal/cases" className={btn.ghost}>
            {t("dash.myCases")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("dash.myCases")} value={data?.counts?.cases ?? 0} icon={FolderOpen} />
        <StatCard label={t("dash.documentCount")} value={data?.counts?.documents ?? 0} icon={FileText} />
        <StatCard label={t("c.findings")} value={data?.counts?.findings ?? 0} icon={Search} />
        <StatCard label={t("dash.unreadMessages")} value={data?.counts?.unreadMessages ?? 0} icon={MessageSquare} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {!primary ? (
            <Card>
              <EmptyState
                icon={FolderOpen}
                title={t("dash.noCases")}
                body={t("dash.noCasesBody")}
                action={
                  <Link to="/" hash="claim" className={btn.primary}>
                    {t("dash.newClaim")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
            </Card>
          ) : (
            <Card>
              <CardHeader
                title={`${primary.reference} · ${primary.title || primary.platform || ""}`}
                subtitle={t("dash.latestUpdate")}
                action={
                  <div className="flex items-center gap-2">
                    {primary.is_demo && <DemoBadge />}
                    <StatusBadge namespace="case" value={primary.status} />
                  </div>
                }
              />
              <div className="space-y-4 p-5">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-navy/45">
                    <span>{t("dash.progress")}</span>
                    <span className="tabular-nums">{primary.progress ?? 0}%</span>
                  </div>
                  <ProgressBar value={primary.progress} />
                </div>

                <dl className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">
                      {t("dash.assignedAgent")}
                    </dt>
                    <dd className="mt-0.5 text-[12px] text-navy">{primary.agent || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">
                      {t("dash.opened")}
                    </dt>
                    <dd className="mt-0.5 text-[12px] text-navy">{formatDate(primary.opened_date || primary.created_date)}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">
                      {t("dash.latestUpdate")}
                    </dt>
                    <dd className="mt-0.5 text-[12px] leading-relaxed text-navy/70">
                      {primary.latest_update || "—"}
                    </dd>
                  </div>
                </dl>

                <Link to="/portal/cases/$caseId" params={{ caseId: primary.id }} className={btn.primary}>
                  {t("dash.caseDetails")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          )}

          {data?.cases?.length > 1 && (
            <Card>
              <CardHeader title={t("dash.myCases")} />
              <ul className="divide-y divide-dash-line">
                {data.cases.slice(1).map((item) => (
                  <li key={item.id}>
                    <Link
                      to="/portal/cases/$caseId"
                      params={{ caseId: item.id }}
                      className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-dash-bg/60"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] font-medium text-navy">
                          {item.reference} · {item.title || item.platform}
                        </span>
                        <span className="block text-[10.5px] text-navy/45">{item.agent || "—"}</span>
                      </span>
                      <StatusBadge namespace="case" value={item.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <Card className="h-fit">
          <CardHeader title={t("dash.recentActivity")} />
          <ActivityFeed items={data?.activity} emptyLabel={t("dash.noActivity")} />
        </Card>
      </div>

      <p className="mt-6 rounded-[3px] border border-dashed border-dash-line bg-white px-4 py-3 text-[10.5px] leading-relaxed text-navy/45">
        {t("dash.findingsDisclaimer")}
      </p>
    </div>
  );
}