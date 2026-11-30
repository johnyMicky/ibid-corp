import { Card, CardHeader } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { countryName } from "@/lib/countries";

export function ClientDetailsCard({ profile }) {
  const { t, language } = useI18n();
  const rows = [
    [t("cf.email"), profile.user_email],
    [t("cf.phone"), profile.phone || "—"],
    [t("cf.residence"), profile.country ? countryName(profile.country, language) : "—"],
    [t("cf.agent"), profile.assigned_agent_email || "—"],
    [t("cf.currency"), profile.preferred_currency || "USD"],
  ];

  return (
    <Card>
      <CardHeader title={t("cf.details")} />
      <dl className="divide-y divide-dash-line">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 px-5 py-2.5">
            <dt className="shrink-0 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-navy/40">{label}</dt>
            <dd className="min-w-0 truncate text-[11.5px] text-navy">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}