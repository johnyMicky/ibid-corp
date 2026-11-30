import { ExternalLink } from "lucide-react";
import { Card, CardHeader } from "@/components/dash/primitives";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { RequestCallDialog } from "@/components/dash/preview/RequestCallDialog";

function initials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const withScheme = (value) => (/^https?:\/\//i.test(value) ? value : `https://${value}`);
const dialNumber = (value) => String(value).replace(/[^\d+]/g, "");

/** One agent detail. Rendered only when the value exists, so nothing sits empty on the card. */
function AgentRow({ label, value, href, external, mono }) {
  if (!value) return null;
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.12em] text-navy/40">{label}</dt>
      <dd className={cn("min-w-0 truncate text-right text-[11px] text-navy", mono && "font-mono")}>
        {href ? (
          <a
            href={href}
            target={external ? "_blank" : undefined}
            rel="noreferrer"
            className="underline decoration-dash-line underline-offset-2 transition hover:text-dash-red"
          >
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

/** The staff member handling the file: name, verified registration details and contact routes. */
export function AgentCard({ record, agent }) {
  const { t } = useI18n();
  const name = agent?.name || record?.agent || "";
  const email = agent?.email || record?.agent_email || "";
  const phone = agent?.phone || "";
  const personalEmail = agent?.personal_email || "";
  const whatsapp = agent?.whatsapp || "";
  const social = agent?.linkedin_url || "";
  const profileUrl = agent?.profile_url || "";

  return (
    <Card className="flex h-full flex-col">
      <CardHeader title={t("bk.agentTitle")} subtitle={record?.reference} />

      <div className="flex-1 px-5 py-4">
        {name && (
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-dash-navy text-[12.5px] font-semibold text-white">
              {initials(name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-navy">{name}</p>
              <p className="text-[10.5px] text-navy/45">{t("bk.agentRole")}</p>
            </div>
          </div>
        )}

        <dl className="mt-4 space-y-2 border-t border-dash-line pt-3">
          <AgentRow label={t("cf.phone")} value={phone} href={phone ? `tel:${dialNumber(phone)}` : undefined} />
          <AgentRow label={t("cf.email")} value={email} href={email ? `mailto:${email}` : undefined} />
          <AgentRow
            label={t("bk.agentPersonalEmail")}
            value={personalEmail}
            href={personalEmail ? `mailto:${personalEmail}` : undefined}
          />
          <AgentRow
            label={t("bk.agentWhatsapp")}
            value={whatsapp}
            href={whatsapp ? `https://wa.me/${dialNumber(whatsapp).replace("+", "")}` : undefined}
            external
          />
          <AgentRow label={t("bk.agentFca")} value={agent?.fca_registration_number} mono />
          <AgentRow label={t("bk.agentFcaId")} value={agent?.fca_id} mono />
          <AgentRow
            label={t("bk.agentLinkedin")}
            value={social ? social.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "") : ""}
            href={social ? withScheme(social) : undefined}
            external
          />
          <AgentRow label={t("bk.reference")} value={record?.reference} mono />
        </dl>
      </div>

      <div className="border-t border-dash-line px-5 py-3">
        {profileUrl && (
          <a
            href={withScheme(profileUrl)}
            target="_blank"
            rel="noreferrer"
            className="mb-2 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium text-dash-red hover:underline"
          >
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
            {t("bk.agentProfile")}
          </a>
        )}
        <button
          type="button"
          disabled
          title={t("bk.readOnly")}
          className="inline-flex h-9 w-full items-center justify-center rounded-[3px] bg-dash-navy text-[11.5px] font-medium text-white opacity-75"
        >
          {t("bk.messageAgent")}
        </button>
        {record?.id && <RequestCallDialog caseId={record.id} />}
        <p className="mt-2 text-center text-[9px] uppercase tracking-[0.12em] text-navy/35">
          {t("bk.agentQuote", { ref: record?.reference || "—" })}
        </p>
      </div>
    </Card>
  );
}