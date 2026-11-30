import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GoogleIcon } from "./GoogleIcon";
import { signInWithProvider } from "@/lib/authMfaFlow";
import { returnToSearch } from "@/lib/authReturnTo";
import { useI18n } from "@/lib/i18n";

// Small pieces the auth pages share.

export const authInputClass =
  "h-11 w-full rounded-[3px] border border-input bg-white px-3 text-[13px] text-navy transition-colors placeholder:text-navy/25 focus:border-slate-900/45 focus:outline-none focus:ring-2 focus:ring-slate-900/5 disabled:opacity-60";

export const authInputWithIconClass = `${authInputClass} pl-9`;

export function AuthError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="mb-4 rounded-[3px] bg-brand/10 p-3 text-[12px] leading-relaxed text-brand">
      {children}
    </div>
  );
}

export function SubmitButton({ busy, busyLabel, children, ...props }) {
  return (
    <Button
      type="submit"
      className="h-11 w-full rounded-[3px] bg-navy text-[13px] font-medium text-white hover:bg-navy/90"
      disabled={busy}
      {...props}
    >
      {busy ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

export function GoogleButton({ returnTo, onError, disabled, disabledHint }) {
  const { t } = useI18n();

  return (
    <div className="mb-5">
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        className="h-11 w-full rounded-[3px] border-border bg-white text-[13px] font-medium text-navy hover:bg-slate-50 disabled:opacity-50"
        onClick={() =>
          signInWithProvider("google", returnTo).catch((err) =>
            onError(err?.message || t("auth.googleError")),
          )
        }
      >
        <GoogleIcon className="mr-2.5 h-[18px] w-[18px]" />
        {t("auth.continueWithGoogle")}
      </Button>
      {disabled && disabledHint && (
        <p className="mt-1.5 text-[10px] leading-relaxed text-navy/40">{disabledHint}</p>
      )}
    </div>
  );
}

export function OrDivider() {
  const { t } = useI18n();
  return (
    <div className="relative mb-5">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-border" />
      </div>
      <div className="relative flex justify-center text-[10px] uppercase tracking-[0.16em]">
        <span className="bg-white px-3 text-navy/35">{t("auth.or")}</span>
      </div>
    </div>
  );
}

// A link between auth screens that carries the way back (?returnTo=) along.
export function AuthLink({ to, returnTo, className = "font-medium text-brand hover:underline", children }) {
  return (
    <Link to={to} search={returnToSearch(returnTo)} className={className}>
      {children}
    </Link>
  );
}