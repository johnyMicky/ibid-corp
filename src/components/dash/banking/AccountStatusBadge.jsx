import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

const TONE = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  frozen: "border-blue-200 bg-blue-50 text-blue-700",
  blocked: "border-red-200 bg-red-50 text-red-700",
  suspended: "border-amber-200 bg-amber-50 text-amber-700",
};

const DOT = {
  active: "bg-emerald-600",
  frozen: "bg-blue-600",
  blocked: "bg-red-600",
  suspended: "bg-amber-600",
};

/** Operational state of one account: active, frozen, blocked or suspended. */
export function AccountStatusBadge({ status = "active", className }) {
  const { t } = useI18n();
  const key = String(status || "active").toLowerCase();
  const tone = TONE[key] || TONE.active;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border px-1.5 py-[2px] text-[9px] font-semibold uppercase tracking-[0.1em]",
        tone,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", DOT[key] || DOT.active)} aria-hidden="true" />
      {t(`ac.acc_${key in TONE ? key : "active"}`)}
    </span>
  );
}