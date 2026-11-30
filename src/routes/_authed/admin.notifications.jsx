import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bell, Mail } from "lucide-react";
import { listClients, sendClientNotification } from "@/lib/admin-fns";
import { getWorkspace, listNotifications, markAllNotificationsRead, markNotificationRead } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import {
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Select,
  btn,
  formatDateTime,
} from "@/components/dash/primitives";

export const Route = createFileRoute("/_authed/admin/notifications")({
  head: () => ({ meta: [{ title: "Notifications — IBID-CORP" }] }),
  component: AdminNotifications,
});

function AdminNotifications() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchNotifications = useServerFn(listNotifications);
  const fetchWorkspace = useServerFn(getWorkspace);
  const fetchClients = useServerFn(listClients);
  const markAll = useServerFn(markAllNotificationsRead);
  const markOne = useServerFn(markNotificationRead);
  const notify = useServerFn(sendClientNotification);

  const [form, setForm] = useState({ email: "", title: "", body: "" });

  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: () => fetchNotifications({ data: {} }),
  });
  const workspace = useQuery({ queryKey: ["workspace"], queryFn: () => fetchWorkspace({ data: {} }) });
  const isAdmin = !!workspace.data?.actor?.isAdmin;
  const clients = useQuery({
    queryKey: ["clients", "options"],
    queryFn: () => fetchClients({ data: { page: 1, pageSize: 100 } }),
    enabled: isAdmin,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["workspace"] });
  };

  const all = useMutation({ mutationFn: () => markAll({ data: {} }), onSuccess: invalidate });
  const one = useMutation({ mutationFn: (id) => markOne({ data: { id } }), onSuccess: invalidate });
  const send = useMutation({
    mutationFn: () => notify({ data: form }),
    onSuccess: () => {
      toast.success(t("dash.notificationSent"));
      setForm({ email: "", title: "", body: "" });
      invalidate();
    },
    onError: () => toast.error(t("dash.errorGeneric")),
  });

  return (
    <div>
      <PageHeader
        eyebrow={t("dash.staffArea")}
        title={t("dash.notifications")}
        actions={
          <button type="button" onClick={() => all.mutate()} className={btn.ghost}>
            {t("dash.markAllRead")}
          </button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={t("dash.notifications")}
            subtitle={`${(notifications.data || []).filter((item) => !item.read).length} ${t("dash.unread")}`}
          />
          {notifications.isLoading && <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.loading")}</p>}
          {notifications.isError && <ErrorState onRetry={() => notifications.refetch()} />}
          {!notifications.isLoading && !notifications.isError && notifications.data?.length === 0 && (
            <EmptyState icon={Bell} title={t("dash.noNotifications")} body={t("dash.nothingYet")} />
          )}
          <ul className="divide-y divide-dash-line">
            {(notifications.data || []).map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => !item.read && one.mutate(item.id)}
                  className={`flex w-full items-start gap-3 px-5 py-3 text-left ${item.read ? "" : "bg-dash-bg/40"}`}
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

        <Card className={isAdmin ? "h-fit" : "hidden"}>
          <CardHeader title={t("dash.sendNotification")} />
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!form.email || !form.title.trim()) return toast.error(t("dash.requiredField"));
              send.mutate();
            }}
            className="space-y-3 p-5"
          >
            <Field label={t("dash.client")} required>
              <Select value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })}>
                <option value="">{t("dash.selectClient")}</option>
                {(clients.data?.items || []).map((client) => (
                  <option key={client.id} value={client.user_email}>
                    {client.full_name || client.user_email}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("dash.title")} required>
              <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
            </Field>
            <Field label={t("dash.description")}>
              <Input value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} />
            </Field>
            <button type="submit" disabled={send.isPending} className={`${btn.primary} w-full`}>
              <Mail className="h-3.5 w-3.5" />
              {t("dash.send")}
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}