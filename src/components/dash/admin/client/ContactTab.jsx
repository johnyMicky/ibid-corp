import { Card, CardHeader, formatDateTime } from "@/components/dash/primitives";
import { countryName, flagEmoji, isStoredCountryCode } from "@/lib/countries";

function Row({ label, children }) {
  return (
    <div>
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-navy/35">{label}</p>
      <p className="mt-1 break-words text-[12px] text-navy">{children}</p>
    </div>
  );
}

const providerLabel = (value, t) => {
  if (value === "email") return t("act.providerEmail");
  if (!value || value === "unknown") return "—";
  return value.charAt(0).toUpperCase() + value.slice(1);
};

export function ContactTab({ t, profile, presence, language }) {
  const residence = isStoredCountryCode(profile.country)
    ? `${flagEmoji(profile.country)} ${countryName(profile.country, language)}`
    : profile.country || "—";

  return (
    <Card>
      <CardHeader title={t("dash.tabContact")} subtitle={profile.user_email} />
      <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
        <Row label={t("dash.email")}>{profile.user_email}</Row>
        <Row label={t("dash.phone")}>{profile.phone || "—"}</Row>
        <Row label={t("cf.residence")}>{residence}</Row>
        <Row label={t("act.language")}>{(profile.locale || "en").toUpperCase()}</Row>
        <Row label={t("act.signIn")}>{providerLabel(profile.auth_provider, t)}</Row>
        <Row label={t("dash.assignedAgent")}>{profile.assigned_agent_email || "—"}</Row>
        <Row label={t("act.lastLogin")}>
          {presence?.last_login ? formatDateTime(presence.last_login) : t("act.neverLoggedIn")}
        </Row>
        <Row label={t("act.lastSeen")}>{presence?.last_seen ? formatDateTime(presence.last_seen) : "—"}</Row>
      </div>
    </Card>
  );
}