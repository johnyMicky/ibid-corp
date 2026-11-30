import { Card, CardHeader, money } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";

export function LinkedAccountsCard({ rows }) {
  const { t } = useI18n();

  return (
    <Card>
      <CardHeader title={t("lk.linkedAccounts")} subtitle={`${rows.length}`} />
      {rows.length === 0 ? (
        <p className="px-5 py-6 text-[11.5px] text-navy/45">{t("cf.noLinked")}</p>
      ) : (
        <ul className="divide-y divide-dash-line">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
              <span className="min-w-0">
                <span className="block truncate text-[11.5px] font-medium text-navy">{row.institution}</span>
                <span className="block truncate text-[9px] uppercase tracking-[0.1em] text-navy/40">
                  {row.kind} · {row.reference || "—"}
                </span>
              </span>
              <span className="shrink-0 text-[11.5px] tabular-nums text-navy">
                {row.balance ? money(row.balance, row.currency || "GBP") : "—"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}