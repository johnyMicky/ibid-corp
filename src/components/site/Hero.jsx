import { Check } from "lucide-react";
import { Image } from "@/components/ui/image";
import { HERO_BULLETS, HERO_STATS } from "@/data/site";
import { ClaimForm } from "./ClaimForm";

const DEFAULT_PHOTOGRAPH =
  "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=80";

export function Hero({ image, stats }) {
  const photograph = image || DEFAULT_PHOTOGRAPH;
  const figures = stats && stats.length ? stats : HERO_STATS;

  return (
    <section className="relative overflow-hidden bg-navy">
      <Image
        src={photograph}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.4]"
      />
      <div className="hero-scrim absolute inset-0" />

      <div className="relative mx-auto grid max-w-[1320px] gap-10 px-5 pb-14 pt-10 sm:px-6 sm:pb-16 sm:pt-12 lg:grid-cols-12 lg:gap-14 lg:px-10 lg:pb-20 lg:pt-14">
        <div className="lg:col-span-7">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[9.5px] font-medium uppercase tracking-[0.2em] text-white/55">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            Independent research practice
            <span className="text-white/20">·</span>
            Est. 2016
          </p>

          <h1 className="mt-5 break-words font-heading text-[32px] font-normal leading-[1.05] tracking-[-0.015em] text-white sm:mt-6 sm:text-[46px] sm:leading-[1.03] lg:text-[62px]">
            Trace the money.
            <br />
            <span className="text-brand">Build the case.</span>
          </h1>

          <p className="mt-6 max-w-[520px] text-[14px] leading-[1.75] text-white/65">
            IBID-CORP is a private-contract research practice. When an investment scheme
            collapses, we reconstruct where the funds went and hand your solicitor an evidence file
            that stands up to challenge.
          </p>

          <ul className="mt-7 space-y-3">
            {HERO_BULLETS.map((bullet) => (
              <li key={bullet} className="flex items-start gap-3 text-[13px] leading-snug text-white/85">
                <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-brand" strokeWidth={2.8} />
                {bullet}
              </li>
            ))}
          </ul>

          <div className="mt-9 grid grid-cols-3 gap-3 border-t border-white/10 pt-6 sm:mt-11 sm:gap-6 sm:pt-7">
            {figures.map((stat) => (
              <div key={stat.label}>
                <p className="font-heading text-[22px] leading-none text-white sm:text-[28px] lg:text-[32px]">
                  {stat.value}
                </p>
                <p className="mt-2 text-[9px] font-medium uppercase tracking-[0.16em] text-white/40">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <ClaimForm />
        </div>
      </div>
    </section>
  );
}