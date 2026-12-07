import { useI18n } from "@/lib/i18n";

const TONES = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  verified: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-dash-red/30 bg-dash-red/5 text-dash-red",
};

export function SubmissionStatus({ status = "pending" }) {
  const { t } = useI18n();
  const key = TONES[status] ? status : "pending";
  return (
    <span className={`inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.1em] ${TONES[key]}`}>
      {t(`submissions.status_${key}`)}
    </span>
  );
}
