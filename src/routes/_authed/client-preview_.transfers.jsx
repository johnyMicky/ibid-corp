import { createFileRoute } from "@tanstack/react-router";
import { Eye } from "lucide-react";
import { ClientPreviewShell } from "@/components/dash/ClientPreviewShell";
import { TransfersView } from "@/components/dash/banking/TransfersView";
import { Card, EmptyState, ErrorState, Loading } from "@/components/dash/primitives";
import useClientPreview, { validatePreviewSearch } from "@/hooks/useClientPreview";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authed/client-preview_/transfers")({
  validateSearch: validatePreviewSearch,
  head: () => ({ meta: [{ title: "Client transfers preview — IBID-CORP" }] }),
  component: PreviewTransfers,
});

function PreviewTransfers() {
  const { t } = useI18n();
  const preview = useClientPreview();
  const data = preview.data;

  return (
    <ClientPreviewShell profile={data?.profile}>
      {preview.isPending && <Loading rows={3} />}
      {preview.isError && <Card><ErrorState onRetry={() => preview.refetch()} /></Card>}
      {preview.isSuccess && !data && <Card><EmptyState icon={Eye} title={t("pv.noDemoClient")} /></Card>}
      {data && (
        <TransfersView
          accountsQuery={{ data: { items: data.linked } }}
          requests={{ data: { items: data.accountRequests }, isSuccess: true }}
          readOnly
        />
      )}
    </ClientPreviewShell>
  );
}
