import { Bell, FileText, FolderOpen, MessageSquare } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { countryName } from "@/lib/countries";
import {
  Card,
  CardHeader,
  DemoBadge,
  ProgressBar,
  StatCard,
  StatusBadge,
  formatDate,
} from "../primitives";

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">{label}</dt>
      <dd className="mt-0.5 text-[12px] text-navy">{children}</dd>
    </div>
  );
}

/** Identity, headline counters and the case the client sees first. */
export function PreviewSummary({ profile, primary, counts, unreadNotifications }) {
  const { t, language } = useI18n();

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("dash.myCases")} value={counts.cases} icon={FolderOpen} />
        <StatCard label={t("dash.documentCount")} value={counts.documents} icon={FileText} />
        <StatCard label={t("dash.messages")} value={counts.messages} icon={MessageSquare} />
        <StatCard label={t("dash.notifications")} value={unreadNotifications} icon={Bell} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {primary ? (
          <Card className="lg:col-span-2">
            <CardHeader
              title={`${primary.reference} · ${primary.title || primary.platform || ""}`}
              subtitle={t("dash.latestUpdate")}
              action={
                <div className="flex items-center gap-2">
                  {primary.is_demo && <DemoBadge />}
                  <StatusBadge namespace="case" value={primary.status} />
                </div>
              }
            />
            <div className="space-y-4 p-5">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-navy/45">
                  <span>{t("dash.progress")}</span>
                  <span className="tabular-nums">{primary.progress ?? 0}%</span>
                </div>
                <ProgressBar value={primary.progress} />
              </div>

              <dl className="grid gap-3 sm:grid-cols-3">
                <Detail label={t("dash.assignedAgent")}>{primary.agent || "—"}</Detail>
                <Detail label={t("pv.opened")}>{primary.opened_date ? formatDate(primary.opened_date) : "—"}</Detail>
                <Detail label={t("pv.reference")}>{primary.reference}</Detail>
              </dl>

              {primary.latest_update && (
                <div className="rounded-[3px] border border-dash-line bg-dash-bg/60 px-3 py-2.5">
                  <p className="text-[11.5px] leading-relaxed text-navy/70">{primary.latest_update}</p>
                </div>
              )}
              {primary.findings_summary && (
                <div>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/40">
                    {t("pv.findings")}
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-navy/60">{primary.findings_summary}</p>
                </div>
              )}
            </div>
          </Card>
        ) : (
          <Card className="lg:col-span-2">
            <p className="px-5 py-8 text-center text-[11.5px] text-navy/45">{t("dash.noCases")}</p>
          </Card>
        )}

        <Card>
          <CardHeader
            title={t("pv.identity")}
            action={<StatusBadge namespace="acct" value={profile.status || "active"} />}
          />
          <div className="space-y-3 p-5">
            <div>
              <p className="font-heading text-[19px] leading-tight text-navy">
                {profile.full_name || profile.user_email}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-navy/45">{profile.user_email}</p>
            </div>
            {profile.is_demo && <DemoBadge />}
            <dl className="space-y-2.5 border-t border-dash-line pt-3">
              <Detail label={t("dash.phone")}>{profile.phone || "—"}</Detail>
              <Detail label={t("dash.country")}>
                {profile.country ? countryName(profile.country, language) : "—"}
              </Detail>
              <Detail label={t("dash.assignedAgent")}>{profile.assigned_agent_email || "—"}</Detail>
              <Detail label={t("pv.memberSince")}>{formatDate(profile.created_date) || "—"}</Detail>
            </dl>
          </div>
        </Card>
      </div>
    </>
  );
}