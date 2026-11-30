import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const TONES = {
  unverified: "border-slate-200 bg-slate-50 text-slate-600",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  verified: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

/** Ownership verification state of a personal wallet address. */
export function OwnershipBadge({ value, className }) {
  const { t } = useI18n();
  const key = value || "unverified";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[2px] border px-1.5 py-[2px] text-[9px] font-medium uppercase tracking-[0.08em]",
        TONES[key] || TONES.unverified,
        className,
      )}
    >
      {t(`pw.status.${key}`)}
    </span>
  );
}