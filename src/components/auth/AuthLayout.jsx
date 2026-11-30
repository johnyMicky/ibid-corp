import { Link } from "@tanstack/react-router";
import { BrandLockup } from "@/components/site/BrandLockup";
import { LanguageSwitcher } from "@/components/site/LanguageSwitcher";
import { useI18n } from "@/lib/i18n";

// Full-screen shell shared by the auth pages, on the site's navy / white-card identity.
export function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  const { t } = useI18n();

  return (
    <div className="flex min-h-screen flex-col bg-navy">
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-[68px] max-w-[1320px] items-center justify-between gap-4 px-6">
          <Link to="/" aria-label="IBID-CORP home">
            <BrandLockup size="sm" />
          </Link>
          <div className="flex items-center gap-5">
            <LanguageSwitcher />
            <Link
              to="/"
              className="hidden text-[11.5px] text-white/55 transition-colors hover:text-white sm:block"
            >
              {t("nav.backToSite")}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-[460px]">
          <div className="mb-6 text-center">
            {Icon && (
              <span className="mb-4 inline-grid h-10 w-10 place-items-center rounded-[3px] bg-brand">
                <Icon className="h-5 w-5 text-white" aria-hidden="true" />
              </span>
            )}
            <h1 className="font-heading text-[30px] leading-tight tracking-[-0.015em] text-white">
              {title}
            </h1>
            {subtitle && <p className="mt-2 text-[12.5px] text-white/55">{subtitle}</p>}
          </div>

          <div className="rounded-[4px] bg-white p-7 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.65)]">
            {children}
          </div>

          {footer && <div className="mt-5 text-center text-[11.5px] text-white/45">{footer}</div>}
        </div>
      </main>

      <footer className="pb-8 text-center text-[10px] uppercase tracking-[0.16em] text-white/25">
        © 2026 IBID-CORP
      </footer>
    </div>
  );
}