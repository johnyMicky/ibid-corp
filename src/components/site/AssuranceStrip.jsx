import { ASSURANCES, PARTNER_LOGOS } from "@/data/site";

export function AssuranceStrip() {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-[1320px] px-6 py-12 lg:px-10 lg:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {ASSURANCES.map((item, index) => (
            <div
              key={item.title}
              className={`py-4 lg:py-1 ${
                index > 0 ? "border-t border-border sm:border-t-0 sm:border-l sm:pl-7 lg:pl-8" : ""
              } ${index === 2 ? "sm:border-t sm:border-l-0 sm:pl-0 lg:border-t-0 lg:border-l lg:pl-8" : ""}`}
            >
              <p className="text-[13px] font-semibold tracking-[-0.005em] text-navy">{item.title}</p>
              <p className="mt-1.5 max-w-[220px] text-[12px] leading-relaxed text-navy/50">
                {item.text}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-11 border-t border-border pt-8">
          <p className="text-center text-[9px] font-medium uppercase tracking-[0.2em] text-navy/35">
            Banks, exchanges and payment processors we work with
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-9 gap-y-4">
            {PARTNER_LOGOS.map((logo, index) => (
              <span
                key={logo}
                className={`text-[14px] tracking-[-0.01em] text-navy/30 ${
                  index % 3 === 0 ? "font-semibold" : index % 3 === 1 ? "font-medium" : "font-normal"
                }`}
              >
                {logo}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}