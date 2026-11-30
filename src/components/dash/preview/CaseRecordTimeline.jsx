import { Card, CardHeader, formatDate } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";

/** Everything confirmed on the file, newest first, as a case timeline. */
export function CaseRecordTimeline({ items }) {
  const { t } = useI18n();

  return (
    <Card className="h-full">
      <CardHeader title={t("bk.caseRecord")} subtitle={t("bk.caseRecordSubtitle")} />

      {items.length === 0 ? (
        <p className="px-5 py-8 text-center text-[11.5px] text-navy/45">{t("dash.noActivity")}</p>
      ) : (
        <ol className="px-5 py-4">
          {items.map((item, index) => (
            <li key={item.id} className="relative pb-5 pl-5 last:pb-0">
              {index < items.length - 1 && (
                <span className="absolute left-[2px] top-3 h-full w-px bg-dash-line" aria-hidden="true" />
              )}
              <span className="absolute left-0 top-1.5 h-1.5 w-1.5 rounded-full bg-dash-red" aria-hidden="true" />
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-navy/40">
                {formatDate(item.created_date)}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-navy">{item.detail || item.action}</p>
              <p className="mt-0.5 text-[10px] text-navy/40">{item.actor_email}</p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}