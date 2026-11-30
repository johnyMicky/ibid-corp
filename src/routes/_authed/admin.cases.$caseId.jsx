import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, FolderOpen } from "lucide-react";
import { getCase } from "@/lib/dash-fns";
import { listClientOptions } from "@/lib/admin-fns";
import { updateDocumentReview } from "@/lib/case-fns";
import { useI18n } from "@/lib/i18n";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ActivityFeed,
  Card,
  CardHeader,
  DemoBadge,
  ErrorState,
  Loading,
  PageHeader,
  ProgressBar,
  StatusBadge,
  btn,
  formatDate,
} from "@/components/dash/primitives";
import { CaseEditor } from "@/components/dash/admin/CaseEditor";
import { FindingsPanel } from "@/components/dash/admin/FindingsPanel";
import { TransactionsPanel } from "@/components/dash/admin/TransactionsPanel";
import { DocumentList, DocumentUploader } from "@/components/dash/documents";
import { Conversation } from "@/components/dash/Conversation";

export const Route = createFileRoute("/_authed/admin/cases/$caseId")({
  head: () => ({ meta: [{ title: "Case file — IBID-CORP" }] }),
  component: AdminCase,
});

function AdminCase() {
  const { caseId } = Route.useParams();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchCase = useServerFn(getCase);
  const fetchOptions = useServerFn(listClientOptions);
  const review = useServerFn(updateDocumentReview);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["case", caseId],
    queryFn: () => fetchCase({ data: { id: caseId } }),
  });
  const options = useQuery({
    queryKey: ["client-options"],
    queryFn: () => fetchOptions({ data: {} }),
    enabled: !!data?.actor?.isAdmin,
  });

  const reviewMutation = useMutation({
    mutationFn: (payload) => review({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["case", caseId] });
      toast.success(t("a.documentReviewed"));
    },
    onError: (error) => toast.error(error?.message || t("dash.errorGeneric")),
  });

  if (isLoading) return <Loading rows={5} />;
  if (isError) return <Card><ErrorState onRetry={() => refetch()} /></Card>;
  if (!data) throw notFound();

  const record = data.case;
  const canManage = data.permissions.canManage;

  return (
    <div>
      <Link to="/admin/cases" className="mb-4 inline-flex items-center gap-1.5 text-[11.5px] text-navy/50 hover:text-navy">
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("dash.cases")}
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

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.client")}</p>
          <p className="mt-1 truncate text-[12px] text-navy">{record.client_name || record.client_email}</p>
          <p className="truncate text-[10px] text-navy/45">{record.client_email}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.assignedAgent")}</p>
          <p className="mt-1 text-[12px] text-navy">{record.agent || "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.progress")}</p>
          <div className="mt-2">
            <ProgressBar value={record.progress} />
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{t("dash.opened")}</p>
          <p className="mt-1 text-[12px] text-navy">{formatDate(record.opened_date || record.created_date)}</p>
        </Card>
      </div>

      {!canManage && (
        <p className="mb-4 rounded-[3px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-[11px] text-amber-700">
          {t("dash.internalOnly")}
        </p>
      )}

      <Tabs defaultValue="file">
        <TabsList className="h-auto flex-wrap justify-start gap-1 rounded-[3px] bg-white p-1">
          <TabsTrigger value="file" className="text-[11.5px]">{t("a.caseDetail")}</TabsTrigger>
          <TabsTrigger value="findings" className="text-[11.5px]">{t("c.findings")}</TabsTrigger>
          <TabsTrigger value="tracing" className="text-[11.5px]">{t("dash.tracing")}</TabsTrigger>
          <TabsTrigger value="documents" className="text-[11.5px]">{t("dash.documents")}</TabsTrigger>
          <TabsTrigger value="messages" className="text-[11.5px]">{t("dash.messages")}</TabsTrigger>
          <TabsTrigger value="activity" className="text-[11.5px]">{t("dash.activity")}</TabsTrigger>
        </TabsList>

        <TabsContent value="file" className="mt-4 space-y-4">
          <CaseEditor
            record={record}
            staff={options.data?.staff || []}
            isAdmin={!!data.actor.isAdmin}
          />
          <Card>
            <CardHeader title={t("dash.internalNotes")} subtitle={t("dash.internalOnly")} />
            <p className="whitespace-pre-wrap px-5 py-4 text-[11.5px] leading-relaxed text-navy/70">
              {record.internal_notes || "—"}
            </p>
          </Card>
        </TabsContent>

        <TabsContent value="findings" className="mt-4">
          <FindingsPanel caseId={record.id} findings={data.findings} documents={data.documents} />
        </TabsContent>

        <TabsContent value="tracing" className="mt-4">
          <TransactionsPanel caseId={record.id} transactions={data.transactions} documents={data.documents} />
        </TabsContent>

        <TabsContent value="documents" className="mt-4 space-y-4">
          <Card>
            <CardHeader title={t("dash.documents")} subtitle={t("c.secureNote")} />
            <DocumentList
              documents={data.documents}
              reviewOptions={["uploaded", "in_review", "accepted", "rejected"]}
              onReview={(document, status) =>
                reviewMutation.mutate({ id: document.id, review_status: status })
              }
            />
          </Card>
          <DocumentUploader cases={[record]} defaultCaseId={record.id} />
        </TabsContent>

        <TabsContent value="messages" className="mt-4">
          <Conversation
            caseId={record.id}
            actor={{ email: data.actor.email, isStaff: true }}
            title={`${record.reference} · ${record.client_name || record.client_email}`}
          />
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <Card>
            <CardHeader title={t("dash.activity")} />
            <ActivityFeed items={data.activity} emptyLabel={t("dash.noActivity")} />
          </Card>
        </TabsContent>
      </Tabs>

      <Link to="/admin/cases" className={`${btn.ghost} mt-5`}>
        <FolderOpen className="h-3.5 w-3.5" />
        {t("dash.back")}
      </Link>
    </div>
  );
}