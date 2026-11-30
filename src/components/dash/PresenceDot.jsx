import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { isOnline, lastSeenLabel } from "@/lib/presence-format";

export function PresenceDot({ lastSeen, label = false, className }) {
  const { language } = useI18n();
  const online = isOnline(lastSeen);

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full",
          online ? "bg-emerald-500" : "bg-navy/20",
        )}
      />
      {label && <span className="text-[10.5px] text-navy/45">{lastSeenLabel(lastSeen, language)}</span>}
    </span>
  );
}