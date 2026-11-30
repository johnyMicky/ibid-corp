import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listActivity } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import { ActivityFeed, Card, CardHeader, ErrorState, Loading, PageHeader } from "@/components/dash/primitives";

export const Route = createFileRoute("/_authed/portal/activity")({
  head: () => ({ meta: [{ title: "Activity history — IBID-CORP" }] }),
  component: ActivityPage,
});

function ActivityPage() {
  const { t } = useI18n();
  const fetchActivity = useServerFn(listActivity);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["activity"],
    queryFn: () => fetchActivity({ data: {} }),
  });

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("dash.activity")} subtitle={t("c.subtitle")} />
      <Card>
        <CardHeader title={t("dash.activity")} subtitle={`${data?.length || 0} ${t("dash.activity")}`} />
        {isLoading && (
          <div className="p-5">
            <Loading rows={4} />
          </div>
        )}
        {isError && <ErrorState onRetry={() => refetch()} />}
        {!isLoading && !isError && <ActivityFeed items={data} emptyLabel={t("dash.noActivity")} />}
      </Card>
    </div>
  );
}