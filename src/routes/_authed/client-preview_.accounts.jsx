import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye } from "lucide-react";
import { getClientPreview } from "@/lib/preview-fns";
import { listAccountRequests } from "@/lib/account-fns";
import { listBankRequests } from "@/lib/bank-fns";
import { useI18n } from "@/lib/i18n";
import { Card, EmptyState, ErrorState, Loading, PageHeader } from "@/components/dash/primitives";
import { ClientPreviewShell } from "@/components/dash/ClientPreviewShell";
import { ClientAccountsView } from "@/components/dash/banking/ClientAccountsView";

export const Route = createFileRoute("/_authed/client-preview_/accounts")({
  head: () => ({ meta: [{ title: "Client accounts preview — IBID-CORP" }] }),
  component: PreviewAccountsPage,
});

/** The client's accounts page as the client sees it, opened from the staff preview. */
function PreviewAccountsPage() {
  const { t } = useI18n();
  const load = useServerFn(getClientPreview);
  const preview = useQuery({ queryKey: ["client-preview"], queryFn: () => load({ data: {} }) });
  const fetchRequests = useServerFn(listAccountRequests);
  const fetchBankRequests = useServerFn(listBankRequests);

  const email = preview.data?.profile?.user_email || "";
  const requests = useQuery({
    queryKey: ["account-requests", email],
    queryFn: () => fetchRequests({ data: { clientEmail: email } }),
    enabled: Boolean(email),
  });
  const bankRequests = useQuery({
    queryKey: ["bank-requests", email],
    queryFn: () => fetchBankRequests({ data: { clientEmail: email } }),
    enabled: Boolean(email),
  });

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

  const { profile, crypto } = preview.data;

  return (
    <ClientPreviewShell profile={profile}>
      <div>
        <PageHeader eyebrow={t("pv.eyebrow")} title={t("ac.title")} subtitle={t("ac.subtitle")} />
        <ClientAccountsView
          readOnly
          currency={profile?.preferred_currency || "USD"}
          records={crypto}
          clientEmail={profile?.user_email}
          requests={requests.data?.items || []}
          requestsLoading={requests.isLoading}
          requestsError={requests.isError}
          onRetryRequests={() => requests.refetch()}
          bankRequests={bankRequests.data?.items || []}
          bankRequestsLoading={bankRequests.isLoading}
          bankRequestsError={bankRequests.isError}
          onRetryBankRequests={() => bankRequests.refetch()}
          onRefresh={() => preview.refetch()}
          refreshing={preview.isFetching}
        />
      </div>
    </ClientPreviewShell>
  );
}