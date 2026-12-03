import { createFileRoute } from "@tanstack/react-router";
import { Eye } from "lucide-react";
import { ClientPreviewShell } from "@/components/dash/ClientPreviewShell";
import { WithdrawalRequestsCard } from "@/components/dash/banking/WithdrawalRequestsCard";
import { Card, CardHeader, EmptyState, ErrorState, Loading, PageHeader } from "@/components/dash/primitives";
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
  const withdrawals = (data?.accountRequests || []).filter((row) => ["withdraw_review", "withdraw"].includes(row.purpose));

  return (
    <ClientPreviewShell profile={data?.profile}>
      <PageHeader eyebrow={t("pv.eyebrow")} title={t("lk.navTransfers")} subtitle={t("lk.transfersBody")} />
      {preview.isPending && <Loading rows={3} />}
      {preview.isError && <Card><ErrorState onRetry={() => preview.refetch()} /></Card>}
      {preview.isSuccess && !data && <Card><EmptyState icon={Eye} title={t("pv.noDemoClient")} /></Card>}
      {data && (
        <>
          <Card>
            <CardHeader title={t("bk.accountsHeld")} subtitle={t("bk.readOnly")} />
            {data.linked.length ? (
              <ul className="divide-y divide-dash-line">
                {data.linked.map((account) => (
                  <li key={account.id} className="px-5 py-3 text-sm">{account.institution}</li>
                ))}
              </ul>
            ) : <p className="px-5 py-3 text-sm">{t("bk.noAccounts")}</p>}
          </Card>
          <WithdrawalRequestsCard withdrawals={withdrawals} />
        </>
      )}
    </ClientPreviewShell>
  );
}
