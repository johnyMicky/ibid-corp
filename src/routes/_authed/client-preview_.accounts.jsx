import { createFileRoute } from "@tanstack/react-router";
import useClientPreview, { validatePreviewSearch } from "@/hooks/useClientPreview";
import { Eye } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Card, EmptyState, ErrorState, Loading, PageHeader } from "@/components/dash/primitives";
import { ClientPreviewShell } from "@/components/dash/ClientPreviewShell";
import { ClientAccountsView } from "@/components/dash/banking/ClientAccountsView";

export const Route = createFileRoute("/_authed/client-preview_/accounts")({
  validateSearch: validatePreviewSearch,
  head: () => ({ meta: [{ title: "Client accounts preview — IBID-CORP" }] }),
  component: PreviewAccountsPage,
});

/** The client's accounts page as the client sees it, opened from the staff preview. */
function PreviewAccountsPage() {
  const { t } = useI18n();
  const preview = useClientPreview();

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
          balances={preview.data.balances}
          mainAccountStatus={profile?.main_account_status}
          clientEmail={profile?.user_email}
          requests={preview.data.accountRequests}
          bankRequests={preview.data.bankRequests}
          onRefresh={() => preview.refetch()}
          refreshing={preview.isFetching}
        />
      </div>
    </ClientPreviewShell>
  );
}