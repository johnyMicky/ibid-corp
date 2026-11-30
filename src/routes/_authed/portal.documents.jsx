import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getClientOverview, listDocuments } from "@/lib/dash-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, ErrorState, Loading, PageHeader } from "@/components/dash/primitives";
import { DocumentList, DocumentUploader } from "@/components/dash/documents";
import { DocumentRequests } from "@/components/dash/links/DocumentRequests";

export const Route = createFileRoute("/_authed/portal/documents")({
  head: () => ({ meta: [{ title: "Documents — IBID-CORP" }] }),
  component: DocumentsPage,
});

function DocumentsPage() {
  const { t } = useI18n();
  const fetchDocuments = useServerFn(listDocuments);
  const fetchOverview = useServerFn(getClientOverview);

  const documents = useQuery({ queryKey: ["documents"], queryFn: () => fetchDocuments({ data: {} }) });
  const overview = useQuery({ queryKey: ["client-overview"], queryFn: () => fetchOverview({ data: {} }) });

  return (
    <div>
      <PageHeader eyebrow={t("dash.clientArea")} title={t("dash.documents")} subtitle={t("c.secureNote")} />

      <div className="space-y-4">
        <DocumentRequests />

        <DocumentUploader cases={overview.data?.cases || []} />

        <Card>
          <CardHeader
            title={t("dash.documents")}
            subtitle={`${documents.data?.length || 0} ${t("dash.documentCount")}`}
          />
          {documents.isLoading && (
            <div className="p-5">
              <Loading rows={3} />
            </div>
          )}
          {documents.isError && <ErrorState onRetry={() => documents.refetch()} />}
          {!documents.isLoading && !documents.isError && <DocumentList documents={documents.data} />}
        </Card>
      </div>
    </div>
  );
}