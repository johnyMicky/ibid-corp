import { Eye, EyeOff, Lock } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";

export function PasswordInput({
  id,
  value,
  onChange,
  autoComplete = "current-password",
  disabled,
  autoFocus,
  minLength,
  maxLength,
}) {
  const [visible, setVisible] = useState(false);
  const { t } = useI18n();

  return (
    <div className="relative">
      <Lock
        className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/25"
        aria-hidden="true"
      />
      <input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        disabled={disabled}
        autoFocus={autoFocus}
        minLength={minLength}
        maxLength={maxLength}
        placeholder="••••••••"
        className="h-11 w-full rounded-[3px] border border-input bg-white pl-9 pr-10 text-[13px] text-navy transition-colors placeholder:text-navy/25 focus:border-slate-900/45 focus:outline-none focus:ring-2 focus:ring-slate-900/5 disabled:opacity-60"
        required
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? t("auth.hide") : t("auth.show")}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-[2px] p-1.5 text-navy/35 transition-colors hover:text-navy"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}