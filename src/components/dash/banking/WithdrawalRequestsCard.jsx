import { Card, CardHeader } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";

export function WithdrawalRequestsCard({ withdrawals = [] }) {
  const { t } = useI18n();
  return (
    <Card className="mt-4">
      <CardHeader title={t("lk.withdrawalRequests")} subtitle={t("lk.withdrawalReviewNote")} />
      {!withdrawals.length && <p className="px-5 py-3 text-sm">{t("lk.noWithdrawalRequests")}</p>}
      <ul className="divide-y divide-dash-line">
        {withdrawals.map((row) => (
          <li key={row.id} className="px-5 py-3 text-sm">
            <div className="flex justify-between gap-3">
              <span>{row.label} · {row.reference}</span>
              <strong>{row.status === "declined" ? t("lk.withdrawalRejected") :
                ["pending", "requested"].includes(row.status) ? t("lk.withdrawalPending") : row.status}</strong>
            </div>
            {row.rejection_comment && <p className="mt-1 whitespace-pre-wrap break-words">{row.rejection_comment}</p>}
          </li>
        ))}
      </ul>
    </Card>
  );
}
