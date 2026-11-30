import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye } from "lucide-react";
import { getClientPreview } from "@/lib/preview-fns";
import { useI18n } from "@/lib/i18n";
import { Card, EmptyState, ErrorState, Loading } from "@/components/dash/primitives";
import { ClientPreviewShell } from "@/components/dash/ClientPreviewShell";
import { LinkedAccountsPage } from "@/components/dash/links/LinkedAccountsPage";

export const Route = createFileRoute("/_authed/client-preview_/linked")({
  head: () => ({ meta: [{ title: "Client linked accounts preview — IBID-CORP" }] }),
  component: PreviewLinkedPage,
});

/** The client's linked accounts page as the client sees it, opened from the staff preview. */
function PreviewLinkedPage() {
  const { t } = useI18n();
  const load = useServerFn(getClientPreview);
  const preview = useQuery({ queryKey: ["client-preview"], queryFn: () => load({ data: {} }) });

  if (preview.isLoading) {
    return (
      <ClientPreviewShell>
        <Loading rows={4} />
      </ClientPreviewShell>
    );
  }

  if (preview.isError) {
    return (
      <ClientPreviewShell>
        <Card>
          <ErrorState onRetry={() => preview.refetch()} />
        </Card>
      </ClientPreviewShell>
    );
  }

  if (!preview.data) {
    return (
      <ClientPreviewShell>
        <Card>
          <EmptyState icon={Eye} title={t("pv.noDemoClient")} />
        </Card>
      </ClientPreviewShell>
    );
  }

  return (
    <ClientPreviewShell profile={preview.data.profile}>
      <LinkedAccountsPage snapshot={preview.data} readOnly />
    </ClientPreviewShell>
  );
}