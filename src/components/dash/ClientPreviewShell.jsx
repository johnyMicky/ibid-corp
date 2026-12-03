import { useEffect, useState } from "react";
import { Link, useRouterState, useSearch } from "@tanstack/react-router";
import { ArrowLeft, ChevronLeft, ChevronRight, Eye, Menu, Moon, Sun, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { LANGUAGES, useI18n } from "@/lib/i18n";
import { BrandLockup } from "@/components/site/BrandLockup";
import { CLIENT_NAV } from "./nav";
import ClientPreviewSelector from "@/components/dash/ClientPreviewSelector";

/**
 * The client portal chrome exactly as a signed-in client sees it, with the menu
 * shown but inert: a staff member is looking, not acting.
 */
const THEME_KEY = "ibid-corp.portal-theme";

// Sections that have their own page inside the preview. Everything else stays
// inert: it only opens in the client's own account.
const PREVIEW_LINKS = {
  "/portal": "/client-preview",
  "/portal/accounts": "/client-preview/accounts",
  "/portal/exchange": "/client-preview/exchange",
  "/portal/exchange-fiat": "/client-preview/exchange-fiat",
  "/portal/linked": "/client-preview/linked",
  "/portal/transfers": "/client-preview/transfers",
};

export function ClientPreviewShell({ profile, children }) {
  const { t, language, setLanguage } = useI18n();
  const { clientId } = useSearch({ strict: false });
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    setDark(window.localStorage.getItem(THEME_KEY) === "dark");
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    window.localStorage.setItem(THEME_KEY, next ? "dark" : "light");
  };

  return (
    <div className={cn("portal-type flex min-h-screen bg-dash-bg", dark && "dash-dark")}>
      {mobileOpen && (
        <button
          type="button"
          aria-label={t("dash.close")}
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-navy/50 lg:hidden"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[248px] max-w-[85vw] flex-col bg-dash-navy text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:max-w-none lg:translate-x-0",
          collapsed ? "lg:w-[72px]" : "lg:w-[248px]",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4">
          <span className="min-w-0">
            {collapsed ? (
              <span className="grid h-7 w-7 place-items-center rounded-[3px] bg-dash-red text-[12px] font-bold">N</span>
            ) : (
              <BrandLockup size="sm" />
            )}
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="text-white/60 hover:text-white lg:hidden"
            aria-label={t("dash.close")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 pb-2 pt-4">
          {!collapsed && (
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">
              {t("dash.clientArea")}
            </p>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-2 pb-4">
          {CLIENT_NAV.map((item) => {
            const Icon = item.icon;
            const target = PREVIEW_LINKS[item.to];
            const active = target ? pathname === target : item.to === "/portal" && pathname === "/client-preview";
            const className = cn(
              "relative mb-0.5 flex items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-[12px]",
              active
                ? "bg-white/10 text-white"
                : target
                  ? "text-white/55 transition hover:bg-white/5 hover:text-white"
                  : "cursor-default text-white/35",
              collapsed && "lg:justify-center",
            );
            const inner = (
              <>
                {active && <span className="absolute left-0 top-1.5 h-5 w-[2px] rounded-r bg-dash-red" />}
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{t(item.key)}</span>}
              </>
            );
            if (target) {
              return (
                <Link key={item.to} to={target} search={{ clientId: clientId || profile?.id }} className={className}>
                  {inner}
                </Link>
              );
            }
            return (
              <div key={item.to} title={t("pv.navNote")} aria-disabled="true" className={className}>
                {inner}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-2">
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            className="hidden w-full items-center gap-2 rounded-[3px] px-2.5 py-2 text-[11.5px] text-white/50 transition hover:bg-white/5 hover:text-white lg:flex"
            title={collapsed ? t("dash.expand") : t("dash.collapse")}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            {!collapsed && t("dash.collapse")}
          </button>
          <Link
            to={profile?.id ? "/admin/clients/$clientId" : "/admin/clients"}
            params={profile?.id ? { clientId: profile.id } : undefined}
            className={cn(
              "flex items-center gap-2 rounded-[3px] px-2.5 py-2 text-[11.5px] text-white/50 transition hover:bg-white/5 hover:text-white",
              collapsed && "lg:justify-center",
            )}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {!collapsed && t("pv.exit")}
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-dash-line bg-white px-3 lg:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="grid h-8 w-8 place-items-center rounded-[3px] text-navy/60 hover:bg-navy/5 lg:hidden"
            aria-label={t("dash.expand")}
          >
            <Menu className="h-4 w-4" />
          </button>

          <p className="hidden text-[11px] font-medium text-navy/45 sm:block">{t("dash.clientArea")}</p>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={dark}
              title={dark ? t("dash.themeLight") : t("dash.themeDark")}
              aria-label={dark ? t("dash.themeLight") : t("dash.themeDark")}
              className="grid h-8 w-8 place-items-center rounded-[3px] border border-dash-line text-navy/55 transition hover:border-navy/30 hover:text-navy"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="mr-1 flex items-center rounded-[3px] border border-dash-line">
              {LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item.code)}
                  className={cn(
                    "px-2 py-[5px] text-[10px] font-semibold tracking-[0.08em] transition",
                    language === item.code ? "bg-dash-navy text-white" : "text-navy/45 hover:text-navy",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <span className="hidden items-center gap-1.5 rounded-[2px] border border-dashed border-amber-300 bg-amber-50 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-amber-700 sm:inline-flex">
              <Eye className="h-3 w-3" aria-hidden="true" />
              {t("pv.readOnly")}
            </span>

            <span className="flex items-center gap-2 rounded-[3px] py-1 pl-1 pr-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-dash-navy text-[11px] font-semibold text-white">
                {String(profile?.full_name || "?").trim().charAt(0).toUpperCase()}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block max-w-[150px] truncate text-[11.5px] font-medium text-navy">
                  {profile?.full_name || "—"}
                </span>
                <span className="block text-[9.5px] uppercase tracking-[0.1em] text-navy/40">
                  {t("role.client")}
                </span>
              </span>
            </span>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden px-3 py-5 sm:px-5 lg:px-7 lg:py-7">
          <div className="mx-auto max-w-[1180px]">
            <p className="mb-5 flex items-start gap-2 rounded-[3px] border border-dashed border-amber-300 bg-amber-50 px-4 py-3 text-[11px] leading-relaxed text-amber-800">
              <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {t("pv.banner", { name: profile?.full_name || "—" })}
            </p>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <ClientPreviewSelector />
              {profile?.id && <Link to="/admin/clients/$clientId" params={{ clientId: profile.id }} className="text-xs font-medium text-dash-red hover:underline">{t("pv.openClient")}</Link>}
            </div>
            {children}
          </div>
        </main>

        <footer className="border-t border-dash-line px-5 py-4 text-center text-[9.5px] uppercase tracking-[0.16em] text-navy/30">
          © 2026 IBID-CORP
        </footer>
      </div>
    </div>
  );
}