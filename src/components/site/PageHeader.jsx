import { SectionLabel } from "./SectionLabel";

export function PageHeader({ label, title, intro, children }) {
  return (
    <section className="bg-navy py-14 text-white lg:py-16">
      <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
        <SectionLabel tone="light">{label}</SectionLabel>
        <h1 className="mt-4 max-w-[820px] font-heading text-[34px] leading-[1.05] tracking-[-0.015em] text-white lg:text-[46px]">
          {title}
        </h1>
        {intro && (
          <p className="mt-5 max-w-[580px] text-[13.5px] leading-[1.75] text-white/60">{intro}</p>
        )}
        {children}
      </div>
    </section>
  );
}