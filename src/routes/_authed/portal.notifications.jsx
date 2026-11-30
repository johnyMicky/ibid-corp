import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bell } from "lucide-react";
import { listNotifications, markAllNotificationsRead, markNotificationRead } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, EmptyState, ErrorState, PageHeader, btn, formatDateTime } from "@/components/dash/primitives";

export const Route = createFileRoute("/_authed/portal/notifications")({
  head: () => ({ meta: [{ title: "Notifications — IBID-CORP" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fetchNotifications = useServerFn(listNotifications);
  const markOne = useServerFn(markNotificationRead);
  const markAll = useServerFn(markAllNotificationsRead);

  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => fetchNotifications({ data: {} }),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["workspace"] });
  };

  const one = useMutation({
    mutationFn: (id) => markOne({ data: { id } }),
    onSuccess: invalidate,
  });
  const all = useMutation({ mutationFn: () => markAll({ data: {} }), onSuccess: invalidate });

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.clientArea")}
        title={t("dash.notifications")}
        actions={
          <button type="button" onClick={() => all.mutate()} disabled={all.isPending} className={btn.ghost}>
            {t("dash.markAllRead")}
          </button>
        }
      />

      <Card>
        <CardHeader title={t("dash.notifications")} subtitle={`${data.filter((item) => !item.read).length} ${t("dash.unread")}`} />
        {isLoading && <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.loading")}</p>}
        {isError && <ErrorState onRetry={() => refetch()} />}
        {!isLoading && !isError && data.length === 0 && (
          <EmptyState icon={Bell} title={t("dash.noNotifications")} body={t("dash.nothingYet")} />
        )}
        <ul className="divide-y divide-dash-line">
          {data.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  if (!item.read) one.mutate(item.id);
                  if (item.link) navigate({ to: item.link });
                }}
                className={`flex w-full items-start gap-3 px-5 py-3 text-left transition hover:bg-dash-bg/60 ${
                  item.read ? "" : "bg-dash-bg/40"
                }`}
              >
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${item.read ? "bg-navy/15" : "bg-dash-red"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-medium text-navy">{item.title}</span>
                  <span className="block text-[11px] text-navy/55">{item.body}</span>
                  <span className="mt-1 block text-[9.5px] text-navy/35">{formatDateTime(item.created_date)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}