import { Paperclip } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** One document upload: a dashed tile that shows the chosen file, or the call to choose one. */
export function DocumentTile({ label, hint, fileName, onPick, inputRef, icon: Icon = Paperclip }) {
  const { t } = useI18n();
  return (
    <div>
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-navy/45">
        {label}
        <span className="ml-1 text-dash-red">*</span>
      </span>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={onPick}
        className="sr-only"
        aria-label={label}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex w-full items-center gap-2 rounded-[3px] border border-dashed px-2.5 py-2 text-left transition",
          fileName
            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
            : "border-navy/25 bg-white text-navy/55 hover:border-navy/40 hover:text-navy/75",
        )}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[11.5px] font-medium">
            {fileName || t("bk.chooseFile")}
          </span>
          {hint && <span className="mt-0.5 block text-[9.5px] leading-snug opacity-70">{hint}</span>}
        </span>
      </button>
    </div>
  );
}