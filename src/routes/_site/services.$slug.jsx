import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Lock } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { SERVICES, getService } from "@/data/services";

export const Route = createFileRoute("/_site/services/$slug")({
  head: ({ params }) => {
    const service = getService(params.slug);
    return {
      meta: [
        { title: `${service ? service.name : "Service"} — IBID-CORP` },
        { name: "description", content: service ? service.short : "IBID-CORP services." },
      ],
    };
  },
  component: ServicePage,
});

function ServicePage() {
  const { slug } = Route.useParams();
  const service = getService(slug);

  if (!service) {
    return (
      <div className="mx-auto max-w-[1320px] px-6 py-24 lg:px-10">
        <h1 className="font-heading text-[32px] text-navy">Service not found</h1>
        <p className="mt-3 text-[13px] text-navy/55">
          That page is no longer available. All four services are listed on the services page.
        </p>
        <Link
          to="/services"
          className="mt-6 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand"
        >
          Back to services
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  const others = SERVICES.filter((item) => item.slug !== service.slug);

  return (
    <>
      <PageHeader label="Service" title={service.name} intro={service.intro} />

      <section className="bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1320px] gap-12 px-6 lg:grid-cols-12 lg:gap-16 lg:px-10">
          <div className="lg:col-span-7">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-navy/40">
              What this covers
            </p>
            <ul className="mt-6 divide-y divide-border border-t border-border">
              {service.includes.map((item) => (
                <li key={item} className="flex gap-3.5 py-4">
                  <Check className="mt-[3px] h-4 w-4 shrink-0 text-brand" strokeWidth={2.6} />
                  <span className="text-[13.5px] leading-[1.7] text-navy/75">{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-10 rounded-[4px] bg-surface p-6">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-navy/40">
                What you receive
              </p>
              <p className="mt-3 font-heading text-[19px] leading-[1.5] text-navy">
                {service.deliverable}
              </p>
            </div>
          </div>

          <aside className="lg:col-span-4 lg:col-start-9">
            <div className="rounded-[4px] border border-border p-6">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-navy/40">
                Start here
              </p>
              <p className="mt-3 text-[12.5px] leading-[1.7] text-navy/60">
                Tell us what happened and what you have kept. We come back within five business days
                with what we can trace, what it would cost and what we would need.
              </p>
              <Link
                to="/"
                hash="claim"
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-[3px] bg-brand px-4 text-[12.5px] font-medium text-white transition hover:brightness-95"
              >
                Start your claim
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/portal"
                className="mt-3 flex items-center gap-1.5 text-[11.5px] text-navy/55 hover:text-navy"
              >
                <Lock className="h-3 w-3" />
                Client portal
              </Link>
            </div>

            <div className="mt-8">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-navy/40">
                Other services
              </p>
              <ul className="mt-4 divide-y divide-border border-t border-border">
                {others.map((item) => (
                  <li key={item.slug}>
                    <Link
                      to="/services/$slug"
                      params={{ slug: item.slug }}
                      className="group flex items-center justify-between gap-3 py-3.5 text-[12.5px] text-navy/75 hover:text-navy"
                    >
                      {item.name}
                      <ArrowRight className="h-3.5 w-3.5 text-navy/25 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to="/services"
              className="mt-8 inline-flex items-center gap-1.5 text-[11.5px] text-navy/50 hover:text-navy"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All services
            </Link>
          </aside>
        </div>
      </section>
    </>
  );
}