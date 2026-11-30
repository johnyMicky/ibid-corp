import { Card, CardHeader } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** How far the records on the file are evidenced, plus wallet ownership. */
export function VerificationCard({ counts, walletsVerified, walletsTotal }) {
  const { t } = useI18n();
  const total = counts.verified + counts.documented + counts.reported;
  const rows = [
    { key: "verified", label: t("cf.verified"), count: counts.verified, tone: "bg-emerald-500" },
    { key: "documented", label: t("cf.documented"), count: counts.documented, tone: "bg-blue-500" },
    { key: "reported", label: t("cf.reported"), count: counts.reported, tone: "bg-slate-400" },
  ];

  return (
    <Card>
      <CardHeader title={t("cf.verification")} />
      <div className="space-y-3 p-5">
        {rows.map((row) => (
          <div key={row.key}>
            <div className="mb-1 flex items-center justify-between text-[10.5px]">
              <span className="text-navy/60">{row.label}</span>
              <span className="tabular-nums text-navy">{row.count}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy/10">
              <div
                className={cn("h-full rounded-full", row.tone)}
                style={{ width: `${total ? (row.count / total) * 100 : 0}%` }}
              />
            </div>
          </div>
        ))}

        <div className="flex items-baseline justify-between border-t border-dash-line pt-3 text-[10.5px]">
          <span className="text-navy/60">{t("cf.walletOwnership")}</span>
          <span className="tabular-nums text-navy">
            {walletsVerified}/{walletsTotal}
          </span>
        </div>
      </div>
    </Card>
  );
}