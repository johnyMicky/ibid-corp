import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageSquare } from "lucide-react";
import { listConversations } from "@/lib/dash-fns";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { lastSeenLabel } from "@/lib/presence-format";
import { PresenceDot } from "@/components/dash/PresenceDot";
import { Card, CardHeader, EmptyState, ErrorState, PageHeader, StatusBadge, formatDateTime } from "@/components/dash/primitives";
import { Toolbar } from "@/components/dash/table";
import { Conversation } from "@/components/dash/Conversation";

export const Route = createFileRoute("/_authed/admin/messages")({
  head: () => ({ meta: [{ title: "Messages — IBID-CORP" }] }),
  component: AdminMessages,
});

function AdminMessages() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const fetchThreads = useServerFn(listConversations);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState("");

  const { data: threads = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["conversations", q],
    queryFn: () => fetchThreads({ data: { q } }),
    refetchInterval: 20000,
  });

  const active = selected || threads[0]?.caseId || "";
  const activeThread = threads.find((thread) => thread.caseId === active);

  return (
    <div>
      <PageHeader eyebrow={t("dash.staffArea")} title={t("dash.messages")} subtitle={t("a.subtitle")} />

      {isError && (
        <Card>
          <ErrorState onRetry={() => refetch()} />
        </Card>
      )}

      {!isError && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="h-fit overflow-hidden">
            <CardHeader title={t("dash.conversations")} subtitle={`${threads.length}`} />
            <Toolbar search={q} onSearch={setQ} placeholder={t("dash.search")} />
            {isLoading && <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("dash.loading")}</p>}
            {!isLoading && threads.length === 0 && (
              <EmptyState icon={MessageSquare} title={t("dash.noMessages")} body={t("dash.nothingYet")} />
            )}
            <ul className="divide-y divide-dash-line">
              {threads.map((thread) => (
                <li key={thread.caseId}>
                  <button
                    type="button"
                    onClick={() => setSelected(thread.caseId)}
                    className={`block w-full px-4 py-3 text-left transition ${
                      thread.caseId === active ? "bg-dash-bg" : "hover:bg-dash-bg/60"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <PresenceDot lastSeen={thread.clientLastSeen} />
                        <span className="truncate text-[11.5px] font-medium text-navy">{thread.clientName}</span>
                      </span>
                      {thread.unread > 0 && (
                        <span className="rounded-full bg-dash-red px-1.5 text-[9px] font-bold text-white">
                          {thread.unread}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-[10.5px] text-navy/45">
                      {thread.reference} · {thread.lastBody}
                    </span>
                    <span className="mt-0.5 block text-[9.5px] text-navy/35">
                      {t("chat.lastSeen")}: {lastSeenLabel(thread.clientLastSeen, language)}
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-2">
                      <StatusBadge namespace="case" value={thread.status} />
                      <span className="text-[9.5px] text-navy/35">{formatDateTime(thread.lastAt)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <div className="lg:col-span-2">
            {active ? (
              <Conversation
                key={active}
                caseId={active}
                actor={{ email: String(user?.email || "").toLowerCase(), isStaff: true }}
                title={activeThread ? `${activeThread.clientName} · ${activeThread.reference}` : t("dash.messages")}
              />
            ) : (
              <Card>
                <EmptyState icon={MessageSquare} title={t("dash.conversations")} body={t("dash.noMessages")} />
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}