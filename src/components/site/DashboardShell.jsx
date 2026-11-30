import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { BrandLockup } from "./BrandLockup";

export function DashboardShell({ eyebrow, title, actions, children }) {
  const { user, logout } = useAuth();
  const { t } = useI18n();

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="bg-navy text-white">
        <div className="mx-auto flex h-[70px] max-w-[1120px] items-center justify-between gap-4 px-6">
          <Link to="/" aria-label="IBID-CORP home">
            <BrandLockup size="sm" />
          </Link>
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="hidden text-[11.5px] text-white/65 transition-colors hover:text-white sm:block"
            >
              {t("nav.dashboard")}
            </Link>
            <Link
              to="/settings"
              className="hidden text-[11.5px] text-white/65 transition-colors hover:text-white sm:block"
            >
              {t("nav.settings")}
            </Link>
            <span className="hidden text-[11.5px] text-white/40 lg:block">{user?.email}</span>
            <button
              type="button"
              onClick={() => logout()}
              className="rounded-[3px] border border-white/25 px-3 py-[6px] text-[11.5px] text-white/90 transition-colors hover:border-white/50"
            >
              {t("nav.logout")}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-navy/40">{eyebrow}</p>
            <h1 className="mt-3 font-heading text-[32px] leading-none text-navy lg:text-[38px]">
              {title}
            </h1>
          </div>
          {actions}
        </div>
        <div className="mt-8">{children}</div>
      </main>

      <footer className="border-t border-border py-5 text-center text-[9.5px] uppercase tracking-[0.16em] text-navy/30">
        © 2026 IBID-CORP
      </footer>
    </div>
  );
}