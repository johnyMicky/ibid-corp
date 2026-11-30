import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, LayoutDashboard, Menu, X } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { BrandLockup } from "./BrandLockup";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { AccountMenu } from "./AccountMenu";

const NAV = [
  { key: "nav.services", to: "/services" },
  { key: "nav.about", to: "/about" },
  { key: "nav.branches", to: "/about", hash: "branches" },
  { key: "nav.resources", to: "/research" },
  { key: "nav.news", to: "/news" },
  { key: "nav.team", to: "/about", hash: "team" },
];

export function SiteHeader({ content = {} }) {
  const [open, setOpen] = useState(false);
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const { t, language } = useI18n();
  const close = () => setOpen(false);
  // A published CMS label wins; the dictionary is the fallback.
  const label = (key) => content?.[key]?.[language] || content?.[key]?.en || t(key);

  return (
    <header className="sticky top-0 z-50 bg-navy text-white">
      <div className="mx-auto flex h-[74px] max-w-[1320px] items-center justify-between gap-6 px-6 lg:px-10">
        <Link to="/" onClick={close} aria-label="IBID-CORP home">
          <BrandLockup />
        </Link>

        <nav className="hidden items-center gap-7 xl:flex">
          {NAV.map((link) => (
            <Link
              key={link.key}
              to={link.to}
              hash={link.hash}
              className="text-[12.5px] text-white/70 transition-colors hover:text-white"
            >
              {label(link.key)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <LanguageSwitcher className="hidden md:flex" />
          <span className="hidden h-4 w-px bg-white/15 md:block" />

          {isLoadingAuth ? (
            <span className="hidden h-8 w-[168px] sm:block" aria-hidden="true" />
          ) : isAuthenticated ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 rounded-[3px] bg-brand px-3.5 py-[8px] text-[12px] font-medium text-white transition hover:brightness-95"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                {t("nav.dashboard")}
              </Link>
              <AccountMenu />
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/login"
                className="rounded-[3px] border border-white/25 px-3.5 py-[7px] text-[12px] text-white/90 transition-colors hover:border-white/50 hover:bg-white/5"
              >
                {label("nav.login")}
              </Link>
              <Link
                to="/register"
                className="rounded-[3px] bg-brand px-3.5 py-[8px] text-[12px] font-medium text-white transition hover:brightness-95"
              >
                {label("nav.register")}
              </Link>
            </div>
          )}

          <Link
            to="/"
            hash="claim"
            className="hidden items-center gap-1.5 rounded-[3px] bg-brand px-3.5 py-[8px] text-[12px] font-medium text-white transition hover:brightness-95 lg:flex"
          >
            {t("nav.claim")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label="Toggle navigation"
            aria-expanded={open}
            className="xl:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-navy px-6 pb-6 pt-3 xl:hidden">
          <nav className="flex flex-col">
            {NAV.map((link) => (
              <Link
                key={link.key}
                to={link.to}
                hash={link.hash}
                onClick={close}
                className="border-b border-white/10 py-3 text-[14px] text-white/80"
              >
                {label(link.key)}
              </Link>
            ))}
          </nav>

          <LanguageSwitcher className="mt-5" />

          <div className="mt-5 flex flex-col gap-2.5">
            {!isLoadingAuth && isAuthenticated && (
              <>
                <Link
                  to="/dashboard"
                  onClick={close}
                  className="flex items-center justify-center gap-2 rounded-[3px] bg-brand py-2.5 text-[13px] font-medium text-white"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  {t("nav.dashboard")}
                </Link>
                <Link
                  to="/settings"
                  onClick={close}
                  className="flex items-center justify-center gap-2 rounded-[3px] border border-white/25 py-2.5 text-[13px] text-white/90"
                >
                  {t("nav.settings")}
                </Link>
              </>
            )}

            {!isLoadingAuth && !isAuthenticated && (
              <>
                <Link
                  to="/login"
                  onClick={close}
                  className="flex items-center justify-center rounded-[3px] border border-white/25 py-2.5 text-[13px] text-white/90"
                >
                  {label("nav.login")}
                </Link>
                <Link
                  to="/register"
                  onClick={close}
                  className="flex items-center justify-center rounded-[3px] bg-brand py-2.5 text-[13px] font-medium text-white"
                >
                  {label("nav.register")}
                </Link>
              </>
            )}

            <Link
              to="/"
              hash="claim"
              onClick={close}
              className="flex items-center justify-center gap-2 rounded-[3px] border border-white/25 py-2.5 text-[13px] text-white/90"
            >
              {t("nav.claim")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}