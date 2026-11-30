import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const TONES = {
  client_reported: "border-navy/15 bg-navy/5 text-navy/55",
  documented: "border-blue-200 bg-blue-50 text-blue-700",
  verified: "border-violet-200 bg-violet-50 text-violet-700",
  confirmed_recovery: "border-emerald-200 bg-emerald-50 text-emerald-700",
  confirmed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  unconfirmed: "border-navy/15 bg-navy/5 text-navy/55",
  under_investigation: "border-amber-200 bg-amber-50 text-amber-700",
};

const VERIFICATION_KEYS = {
  client_reported: "val.clientReported",
  documented: "val.documented",
  verified: "val.verified",
  confirmed_recovery: "val.confirmed",
  confirmed: "cr.verConfirmed",
  unconfirmed: "cr.verUnconfirmed",
  under_investigation: "cr.verInvestigating",
};

const base = "inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9px] font-medium uppercase tracking-[0.08em]";

export function VerificationBadge({ value, className }) {
  const { t } = useI18n();
  const key = value || "client_reported";
  return (
    <span className={cn(base, TONES[key] || TONES.client_reported, className)}>
      {t(VERIFICATION_KEYS[key] || VERIFICATION_KEYS.client_reported)}
    </span>
  );
}

const SOURCE_TONES = {
  administrator: "border-blue-200 bg-blue-50 text-blue-700",
  demo_simulation: "border-amber-300 bg-amber-50 text-amber-700",
  blockchain: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const SOURCE_KEYS = {
  administrator: "cr.srcAdmin",
  demo_simulation: "cr.srcDemo",
  blockchain: "cr.srcChain",
};

export function EntrySourceBadge({ value, className }) {
  const { t } = useI18n();
  const key = value || "administrator";
  return (
    <span className={cn(base, SOURCE_TONES[key] || SOURCE_TONES.administrator, className)}>
      {t(SOURCE_KEYS[key] || SOURCE_KEYS.administrator)}
    </span>
  );
}

export function RecordTypeLabel({ value }) {
  const { t } = useI18n();
  return t(`cr.t.${value || "research"}`);
}