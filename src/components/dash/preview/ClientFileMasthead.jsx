import { ArrowLeftRight, ArrowRight, Landmark, Mail, MapPin, Phone, Wallet } from "lucide-react";
import { Card, DemoBadge, StatusBadge, formatDate } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { countryName } from "@/lib/countries";
import { Pill } from "@/components/dash/banking/Pill";

const KIND_ICON = { bank: Landmark, exchange: ArrowLeftRight, wallet: Wallet };

/** The masthead of the client file: who the file belongs to and what is connected to it. */
export function ClientFileMasthead({ profile, linked = [], openCases = 0, verified = false }) {
  const { t, language } = useI18n();
  const residence = profile.country ? countryName(profile.country, language) : "—";
  const contacts = [
    { icon: Mail, value: profile.user_email },
    { icon: Phone, value: profile.phone || "—" },
    { icon: MapPin, value: residence },
  ];
  const facts = [
    [t("cf.openCases"), String(openCases)],
    [t("cf.agent"), profile.assigned_agent_email || "—"],
    [t("cf.memberSince"), formatDate(profile.created_date) || "—"],
    [t("cf.currency"), profile.preferred_currency || "USD"],
  ];

  return (
    <Card className="h-full p-5">
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.26em] text-dash-red">{t("cf.eyebrow")}</p>

      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <h1 className="font-heading text-[30px] leading-none text-navy">
          {profile.full_name || profile.user_email}
        </h1>
        <StatusBadge namespace="acct" value={profile.status || "active"} />
        {profile.is_demo && <DemoBadge />}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Pill tone={verified ? "green" : "amber"}>
          {verified ? t("bk.verificationComplete") : t("bk.verificationPending")}
        </Pill>
        <span
          className="inline-flex items-center gap-1 text-[11px] font-medium text-dash-red"
          title={t("bk.readOnly")}
        >
          {t("bk.completeVerification")}
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </span>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-dash-line pt-3">
        {contacts.map(({ icon: Icon, value }) => (
          <li key={value} className="flex items-center gap-1.5 text-[11.5px] text-navy/60">
            <Icon className="h-3 w-3 text-navy/30" aria-hidden="true" />
            <span className="truncate">{value}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 border-t border-dash-line pt-3">
        <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">
          {t("bk.connectedToCredential")}
        </p>
        {linked.length === 0 ? (
          <p className="mt-1.5 text-[11px] text-navy/40">{t("bk.noAccounts")}</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {linked.map((account) => {
              const Icon = KIND_ICON[account.kind] || Landmark;
              return (
                <li
                  key={account.id}
                  className="inline-flex items-center gap-1.5 rounded-[3px] border border-dash-line bg-dash-bg/60 px-2 py-1 text-[10.5px] text-navy/70"
                >
                  <Icon className="h-3 w-3 text-navy/40" aria-hidden="true" />
                  {account.institution}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-dash-line pt-3 sm:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/40">{label}</dt>
            <dd className="mt-0.5 truncate text-[11.5px] text-navy">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}