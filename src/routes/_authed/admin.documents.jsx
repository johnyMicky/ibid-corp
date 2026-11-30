import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { listCases, listDocuments } from "@/lib/dash-fns";
import { updateDocumentReview } from "@/lib/case-fns";
import { useI18n } from "@/lib/i18n";
import { Card, CardHeader, ErrorState, Loading, PageHeader, Select } from "@/components/dash/primitives";
import { DocumentList } from "@/components/dash/documents";

export const Route = createFileRoute("/_authed/admin/documents")({
  head: () => ({ meta: [{ title: "Documents — IBID-CORP" }] }),
  component: AdminDocuments,
});

function AdminDocuments() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const fetchDocuments = useServerFn(listDocuments);
  const fetchCases = useServerFn(listCases);
  const review = useServerFn(updateDocumentReview);
  const [caseId, setCaseId] = useState("");

  const documents = useQuery({
    queryKey: ["documents", caseId],
    queryFn: () => fetchDocuments({ data: caseId ? { caseId } : {} }),
  });
  const cases = useQuery({
    queryKey: ["cases", "all"],
    queryFn: () => fetchCases({ data: { page: 1, pageSize: 200 } }),
  });

  const mutation = useMutation({
    mutationFn: (payload) => review({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["case"] });
      toast.success(t("a.documentReviewed"));
    },
    onError: (error) => toast.error(error?.message || t("dash.errorGeneric")),
  });

  return (
    <div>
      <PageHeader eyebrow={t("dash.staffArea")} title={t("dash.documents")} subtitle={t("c.secureNote")} />

      <Card>
        <CardHeader
          title={t("dash.documents")}
          subtitle={`${documents.data?.length || 0} ${t("dash.documentCount")}`}
          action={
            <Select
              value={caseId}
              onChange={(event) => setCaseId(event.target.value)}
              className="h-8 w-auto min-w-[190px] text-[11px]"
            >
              <option value="">{t("dash.all")}</option>
              {(cases.data?.items || []).map((item) => (
                <option key={item.id} value={item.id}>{item.reference}</option>
              ))}
            </Select>
          }
        />
        {documents.isLoading && (
          <div className="p-5">
            <Loading rows={3} />
          </div>
        )}
        {documents.isError && <ErrorState onRetry={() => documents.refetch()} />}
        {!documents.isLoading && !documents.isError && (
          <DocumentList
            documents={documents.data}
            reviewOptions={["uploaded", "in_review", "accepted", "rejected"]}
            onReview={(document, status) => mutation.mutate({ id: document.id, review_status: status })}
          />
        )}
      </Card>
    </div>
  );
}