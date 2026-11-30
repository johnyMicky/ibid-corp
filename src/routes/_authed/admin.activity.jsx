import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity,
  CalendarPlus,
  CircleDot,
  Clock3,
  RefreshCw,
  UserCheck,
  UserPlus,
  Users,
  WifiOff,
} from "lucide-react";
import { getUserActivity } from "@/lib/activity-fns";
import { useI18n } from "@/lib/i18n";
import { ActivityTable } from "@/components/dash/ActivityTable";
import { Card, ErrorState, PageHeader, StatCard, btn } from "@/components/dash/primitives";

export const Route = createFileRoute("/_authed/admin/activity")({
  head: () => ({ meta: [{ title: "User activity — IBID-CORP" }] }),
  component: ActivityPage,
});

const INITIAL = {
  q: "",
  presence: "all",
  active: "all",
  registered: "all",
  country: "",
  language: "",
  status: "",
};

function ActivityPage() {
  const { t } = useI18n();
  const fetchActivity = useServerFn(getUserActivity);
  const [filters, setFilters] = useState(INITIAL);
  const [sort, setSort] = useState("created");
  const [dir, setDir] = useState("desc");

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["user-activity", filters, sort, dir],
    queryFn: () => fetchActivity({ data: { ...filters, sort, dir } }),
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  const stats = data?.stats;
  const updatedAt = data?.generatedAt
    ? new Date(data.generatedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "—";

  const onSort = (key) => {
    if (sort === key) {
      setDir(dir === "asc" ? "desc" : "asc");
      return;
    }
    setSort(key);
    setDir(key === "created" || key === "lastSeen" ? "desc" : "asc");
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.staffArea")}
        title={t("act.title")}
        subtitle={t("act.subtitle")}
        actions={
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-navy/40">
              {t("act.updatedAt")} {updatedAt}
            </span>
            <button type="button" onClick={() => refetch()} className={btn.ghost}>
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
              {t("act.refresh")}
            </button>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard label={t("act.totalClients")} value={stats?.totalClients ?? "—"} icon={Users} />
        <StatCard label={t("act.totalUsers")} value={stats?.totalUsers ?? "—"} icon={UserCheck} />
        <StatCard label={t("act.online")} value={stats?.online ?? "—"} icon={CircleDot} />
        <StatCard label={t("act.offline")} value={stats?.offline ?? "—"} icon={WifiOff} />
        <StatCard label={t("act.activeToday")} value={stats?.activeToday ?? "—"} icon={Activity} />
        <StatCard label={t("act.active7d")} value={stats?.active7d ?? "—"} icon={Clock3} />
        <StatCard label={t("act.active30d")} value={stats?.active30d ?? "—"} icon={Clock3} />
        <StatCard label={t("act.newToday")} value={stats?.newToday ?? "—"} icon={UserPlus} />
        <StatCard label={t("act.newMonth")} value={stats?.newMonth ?? "—"} icon={CalendarPlus} />
        <StatCard label={t("act.staff")} value={stats?.staff ?? "—"} icon={Users} />
      </div>

      {isError && (
        <Card>
          <ErrorState onRetry={() => refetch()} />
        </Card>
      )}

      {!isError && isLoading && <p className="px-1 py-6 text-[11.5px] text-navy/45">{t("dash.loading")}</p>}

      {!isError && data && (
        <ActivityTable
          rows={data.rows}
          filters={filters}
          onChange={setFilters}
          sort={sort}
          dir={dir}
          onSort={onSort}
          countries={data.countries || []}
          languages={data.languages || []}
        />
      )}
    </div>
  );
}