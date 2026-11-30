import { BOUNDARIES } from "@/data/site";
import { SectionLabel } from "./SectionLabel";

export function BoundariesSection() {
  return (
    <section className="bg-navy py-16 text-white lg:py-24">
      <div className="mx-auto grid max-w-[1320px] gap-12 px-6 lg:grid-cols-12 lg:gap-16 lg:px-10">
        <div className="lg:col-span-5">
          <SectionLabel number="03" tone="light">
            Boundaries
          </SectionLabel>
          <h2 className="mt-4 font-heading text-[34px] leading-[1.05] tracking-[-0.015em] text-white lg:text-[44px]">
            What we will never do.
          </h2>
          <p className="mt-5 max-w-[340px] text-[13px] leading-[1.75] text-white/55">
            If a firm offering to recover your money asks for any of the following, treat it as a
            second fraud and stop.
          </p>
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <ul className="divide-y divide-white/10 border-t border-white/10">
            {BOUNDARIES.map((item) => (
              <li key={item} className="flex gap-4 py-5">
                <span className="mt-[10px] h-px w-4 shrink-0 bg-brand" />
                <span className="text-[13.5px] leading-[1.7] text-white/80">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}