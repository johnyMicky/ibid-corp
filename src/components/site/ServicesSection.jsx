import { SectionLabel } from "./SectionLabel";
import { ServiceCards } from "./ServiceCards";

export function ServicesSection() {
  return (
    <section id="services" className="scroll-mt-24 bg-surface py-16 lg:py-24">
      <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionLabel number="02">How we help</SectionLabel>
            <h2 className="mt-4 font-heading text-[34px] leading-[1.05] tracking-[-0.015em] text-navy lg:text-[46px]">
              Four services, one file.
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="max-w-[420px] text-[13.5px] leading-relaxed text-navy/55 lg:ml-auto">
              Most clients start with a trace and end with a solicitor. You can stop at any stage,
              and the work already done travels with you.
            </p>
          </div>
        </div>

        <div className="mt-11">
          <ServiceCards />
        </div>
      </div>
    </section>
  );
}