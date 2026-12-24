import { Link } from "@tanstack/react-router";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { FOOTER_COLUMNS } from "@/data/site";
import { useI18n } from "@/lib/i18n";
import { BrandLockup } from "./BrandLockup";

const DEFAULT_WHATSAPP = "+33 7 53 30 10 34";
const DEFAULT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || "compliance@ibid-corp.support";
const COMPANY = "IBID CONSULTANCY LTD";
const COMPANY_NUMBER = "13747840";
const REGISTERED_OFFICE = "4 Allerton Walk, London, England, N7 7RN";

export function SiteFooter({ content }) {
  const { language } = useI18n();
  const pick = (key, fallback) => content?.[key]?.[language] || content?.[key]?.en || fallback;
  const whatsapp = pick("contact.whatsapp", DEFAULT_WHATSAPP);
  const email = pick("contact.email", DEFAULT_EMAIL);

  return (
    <footer className="bg-navy pb-8 pt-16 text-white">
      <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <BrandLockup />
            <p className="mt-5 max-w-[300px] text-[12px] leading-[1.75] text-white/50">
              Private-contract financial-market research. We trace lost funds and prepare the
              evidence that banks, exchanges and solicitors act on.
            </p>
            <div className="mt-6 space-y-2.5">
              <a
                href={`https://wa.me/${whatsapp.replace(/[^\d]/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-[12px] text-white/70 transition-colors hover:text-white"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0 text-white/35" />
                WhatsApp {whatsapp}
              </a>
              <a
                href={`mailto:${email}`}
                className="flex items-center gap-2.5 text-[12px] text-white/70 transition-colors hover:text-white"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-white/35" />
                {email}
              </a>
              <p className="flex items-start gap-2.5 text-[12px] leading-[1.6] text-white/70">
                <MapPin className="mt-[2px] h-3.5 w-3.5 shrink-0 text-white/35" />
                <span>
                  {COMPANY}
                  <br />
                  {REGISTERED_OFFICE}
                </span>
              </p>
            </div>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <div key={column.heading} className="lg:col-span-2 lg:col-start-auto">
              <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-white/35">
                {column.heading}
              </p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      hash={link.hash}
                      className="text-[12px] text-white/65 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 lg:flex-row lg:items-start lg:justify-between">
          <p className="max-w-[820px] text-[10px] leading-[1.7] text-white/35">
            {COMPANY} · Company registration number {COMPANY_NUMBER} · Registered office:{" "}
            {REGISTERED_OFFICE}. IBID-CORP is an independent research practice. We are not a law
            firm, a regulated financial adviser or a payment institution. We never hold, receive or
            transfer client funds. Nothing on this site constitutes legal or financial advice, and
            no outcome is guaranteed.
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-4">
            <Link to="/terms" className="text-[9.5px] uppercase tracking-[0.18em] text-white/35 hover:text-white/70">
              Terms
            </Link>
            <Link to="/privacy" className="text-[9.5px] uppercase tracking-[0.18em] text-white/35 hover:text-white/70">
              Privacy
            </Link>
            <p className="text-[9.5px] font-medium uppercase tracking-[0.18em] text-white/35">
              © 2026 IBID-CORP
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
