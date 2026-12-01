import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { Image } from "@/components/ui/image";
import { PageHeader } from "@/components/site/PageHeader";
import { SectionLabel } from "@/components/site/SectionLabel";
import { AssessmentCta } from "@/components/site/AssessmentCta";
import { HERO_STATS, OFFICES, TEAM } from "@/data/site";

export const Route = createFileRoute("/_site/about")({
  head: () => ({
    meta: [
      { title: "About us — IBID-CORP" },
      {
        name: "description",
        content:
          "An independent financial research practice. We reconstruct where money went and prepare the evidence that banks, exchanges and solicitors act on.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <>
      <PageHeader
        label="01 — About us"
        title="A research practice, not a claims agent."
        intro="IBID-CORP reconstructs where money went when an investment scheme collapses, and prepares the evidence that banks, exchanges and solicitors act on."
      />

      <section className="bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1320px] gap-12 px-6 lg:grid-cols-12 lg:gap-16 lg:px-10">
          <div className="lg:col-span-5">
            <h2 className="font-heading text-[30px] leading-[1.1] tracking-[-0.015em] text-navy lg:text-[36px]">
              Built on the file, not the pitch.
            </h2>
            <div className="mt-6 grid grid-cols-3 gap-6 border-t border-border pt-6">
              {HERO_STATS.map((stat) => (
                <div key={stat.label}>
                  <p className="font-heading text-[26px] leading-none text-navy">{stat.value}</p>
                  <p className="mt-2 text-[9px] font-medium uppercase tracking-[0.16em] text-navy/40">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-5 lg:col-span-6 lg:col-start-7">
            <p className="text-[14px] leading-[1.8] text-navy/70">
              IBID-CORP is an independent financial research practice. We reconstruct the movement
              of funds behind a failed scheme and set out, in writing, what the available records
              can actually support.
            </p>
            <p className="text-[14px] leading-[1.8] text-navy/70">
              We do the opposite. Every matter begins with a trace and a written assessment of what
              can be evidenced. Fees are fixed and agreed in writing before work starts. We never
              take a share of a recovery, we never hold client funds, and we publish findings that
              end a matter as readily as findings that extend it.
            </p>
            <p className="text-[14px] leading-[1.8] text-navy/70">
              The work is done by named agents, with local counsel in every
              jurisdiction we file in. When a file reaches court, the person who built the trace is
              the person who explains it.
            </p>
          </div>
        </div>
      </section>

      <section id="branches" className="scroll-mt-24 bg-surface py-16 lg:py-20">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
          <SectionLabel>Branches</SectionLabel>
          <h2 className="mt-4 font-heading text-[30px] leading-[1.1] tracking-[-0.015em] text-navy lg:text-[38px]">
            Office contact information.
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {OFFICES.map((office) => (
              <div key={office.city} className="flex flex-col rounded-[4px] border border-border bg-white p-6">
                <p className="text-[9px] font-medium uppercase tracking-[0.18em] text-brand">
                  {office.role}
                </p>
                <h3 className="mt-3 font-heading text-[22px] leading-none text-navy">
                  {office.city}
                </h3>
                <p className="mt-1 text-[11.5px] text-navy/45">{office.country}</p>
                <div className="mt-4 space-y-2 border-t border-border pt-4 text-[11.5px] text-navy/60">
                  <p className="flex gap-2">
                    <MapPin className="mt-[2px] h-3.5 w-3.5 shrink-0 text-navy/30" />
                    {office.address}
                  </p>
                  {office.phone && <p className="flex gap-2">
                    <Phone className="mt-[2px] h-3.5 w-3.5 shrink-0 text-navy/30" />
                    <a href={`tel:${office.phone.replace(/[^\d+]/g, "")}`}>
                      {office.phoneLabel && `${office.phoneLabel} · `}
                      {office.phone}
                    </a>
                  </p>}
                </div>
                {office.focus && <p className="mt-4 text-[11px] leading-relaxed text-navy/45">{office.focus}</p>}
                {office.hours && <p className="mt-2 text-[10.5px] uppercase tracking-[0.1em] text-navy/35">
                  {office.hours}
                </p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="team" className="scroll-mt-24 bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
          <div className="grid items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionLabel>Team</SectionLabel>
              <h2 className="mt-4 font-heading text-[30px] leading-[1.1] tracking-[-0.015em] text-navy lg:text-[38px]">
                The people on the file.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-[13px] leading-relaxed text-navy/55 lg:text-right">
                No account managers, no handovers. One named agent owns your matter end to end.
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TEAM.map((person) => (
              <div key={person.name} className="overflow-hidden rounded-[4px] border border-border">
                <div className="relative aspect-[4/3] bg-navy/10">
                  <Image src={person.image} alt={person.name} className="h-full w-full object-cover" />
                </div>
                <div className="border-t border-border p-5">
                  <p className="text-[14px] font-semibold text-navy">{person.name}</p>
                  <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-brand">
                    {person.role}
                  </p>
                  <p className="mt-3 text-[11.5px] leading-relaxed text-navy/55">{person.bio}</p>
                  <p className="mt-3 text-[10px] uppercase tracking-[0.12em] text-navy/35">
                    {person.office}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-border pt-6">
            <Link
              to="/"
              hash="claim"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand"
            >
              Start your claim
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <a
              href="mailto:enquiries@ibid-corp.com"
              className="inline-flex items-center gap-1.5 text-[12px] text-navy/55 hover:text-navy"
            >
              <Mail className="h-3.5 w-3.5" />
              enquiries@ibid-corp.com
            </a>
          </div>
        </div>
      </section>

      <AssessmentCta />
    </>
  );
}