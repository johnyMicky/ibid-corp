import { IllustrativeScenarios } from "@/components/dash/crypto/IllustrativeScenarios";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, FolderOpen } from "lucide-react";
import { getCase } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  StatusBadge,
  btn,
  formatDate,
} from "@/components/dash/primitives";
import { Conversation } from "@/components/dash/Conversation";
import { DocumentList, DocumentUploader } from "@/components/dash/documents";
import { FindingsList, TransactionsTable } from "@/components/dash/records";

export const Route = createFileRoute("/_authed/portal/cases/$caseId")({
  head: () => ({ meta: [{ title: "Case — IBID-CORP" }] }),
  component: ClientCase,
});

function ClientCase() {
  const { caseId } = Route.useParams();
  const { t } = useI18n();
  const fetchCase = useServerFn(getCase);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["case", caseId],
    queryFn: () => fetchCase({ data: { id: caseId } }),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <PageHeader title={t("dash.loading")} />
        <Loading rows={4} />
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
  if (!data) throw notFound();

  const record = data.case;

  return (
    <div>
      <Link to="/portal/cases" className="mb-4 inline-flex items-center gap-1.5 text-[11.5px] text-navy/50 hover:text-navy">
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("dash.myCases")}
      </Link>

      <PageHeader
        eyebrow={record.reference}
        title={record.title || record.platform || record.reference}
        subtitle={record.description}
        actions={
          <div className="flex items-center gap-2">
            {record.is_demo && <DemoBadge />}
            <StatusBadge namespace="case" value={record.status} />
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-4">
        <Card className="lg:col-span-3">
          <div className="grid gap-4 p-5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-navy/45">
                <span>{t("dash.progress")}</span>
                <span className="tabular-nums">{record.progress ?? 0}%</span>
              </div>
              <ProgressBar value={record.progress} />
            </div>
            <div>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.assignedAgent")}</p>
              <p className="mt-0.5 text-[12px] text-navy">{record.agent || "—"}</p>
            </div>
            <div>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.jurisdiction")}</p>
              <p className="mt-0.5 text-[12px] text-navy">{record.country || "—"}</p>
            </div>
            <div>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.opened")}</p>
              <p className="mt-0.5 text-[12px] text-navy">{formatDate(record.opened_date || record.created_date)}</p>
            </div>
            <div>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.accounts")}</p>
              <p className="mt-0.5 text-[12px] text-navy">{record.accounts?.length || 0}</p>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.latestUpdate")}</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-navy/70">{record.latest_update || "—"}</p>
          <p className="mt-4 rounded-[3px] bg-dash-bg px-3 py-2 text-[10px] leading-relaxed text-navy/45">
            {t("dash.findingsDisclaimer")}
          </p>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="mt-5">
        <TabsList className="h-auto flex-wrap justify-start gap-1 rounded-[3px] bg-white p-1">
          <TabsTrigger value="overview" className="text-[11.5px]">{t("c.caseDetails")}</TabsTrigger>
          <TabsTrigger value="findings" className="text-[11.5px]">{t("c.findings")}</TabsTrigger>
          <TabsTrigger value="tracing" className="text-[11.5px]">{t("dash.tracing")}</TabsTrigger>
          <TabsTrigger value="documents" className="text-[11.5px]">{t("dash.documents")}</TabsTrigger>
          <TabsTrigger value="messages" className="text-[11.5px]">{t("dash.messages")}</TabsTrigger>
          <TabsTrigger value="activity" className="text-[11.5px]">{t("dash.activity")}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4">
          <Card>
            <CardHeader title={t("c.caseDetails")} />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div>
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.description")}</p>
                <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-navy/70">{record.description || "—"}</p>
              </div>
              <div>
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.clientNotes")}</p>
                <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-navy/70">{record.client_notes || "—"}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.summary")}</p>
                <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-navy/70">{record.findings_summary || "—"}</p>
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="findings" className="mt-4">
          <Card>
            <CardHeader title={t("c.findings")} subtitle={t("c.findingsBody")} />
            <FindingsList findings={data.findings} />
          </Card>
        </TabsContent>

        <TabsContent value="tracing" className="mt-4 space-y-4">
          <Card>
            <CardHeader title={t("dash.tracing")} subtitle={t("c.tracingBody")} />
            <TransactionsTable transactions={data.transactions} />
          </Card>
          <IllustrativeScenarios scenarios={data.scenarios} />
        </TabsContent>

        <TabsContent value="documents" className="mt-4 space-y-4">
          <Card>
            <CardHeader title={t("dash.documents")} subtitle={t("c.secureNote")} />
            <DocumentList documents={data.documents} />
          </Card>
          <DocumentUploader cases={[record]} defaultCaseId={record.id} />
        </TabsContent>

        <TabsContent value="messages" className="mt-4">
          {data.permissions.canWrite ? (
            <Conversation caseId={record.id} actor={data.actor} />
          ) : (
            <Card>
              <EmptyState icon={FolderOpen} title={t("dash.messages")} body={t("dash.suspendedNotice")} />
            </Card>
          )}
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <Card>
            <CardHeader title={t("dash.activity")} />
            <ActivityFeed items={data.activity} emptyLabel={t("dash.noActivity")} />
          </Card>
        </TabsContent>
      </Tabs>

      <Link to="/portal/cases" className={`${btn.ghost} mt-5`}>
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("dash.back")}
      </Link>
    </div>
  );
}