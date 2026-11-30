import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SERVICES } from "@/data/services";

export function ServiceCards({ services = SERVICES }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
      {services.map((service) => {
        const Icon = service.icon;
        return (
          <Link
            key={service.slug}
            to="/services/$slug"
            params={{ slug: service.slug }}
            className="group flex h-full flex-col rounded-[4px] border border-border/70 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,32,0.04)] transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(16,24,32,0.35)]"
          >
            <span className="grid h-9 w-9 place-items-center rounded-[3px] bg-brand/10">
              <Icon className="h-[17px] w-[17px] text-navy" strokeWidth={1.9} />
            </span>
            <h3 className="mt-5 text-[14.5px] font-semibold text-navy">{service.name}</h3>
            <p className="mt-2.5 flex-1 text-[12.5px] leading-[1.65] text-navy/55">
              {service.short}
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-[12px] font-medium text-brand">
              Learn more
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}