import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/site/PageHeader";
import { ServiceCards } from "@/components/site/ServiceCards";
import { AssessmentCta } from "@/components/site/AssessmentCta";

export const Route = createFileRoute("/_site/services/")({
  head: () => ({
    meta: [
      { title: "Services — IBID-CORP" },
      {
        name: "description",
        content:
          "Trace, investigation, legal evidence and solicitor coordination. Four services, one file, fixed fees agreed in writing.",
      },
    ],
  }),
  component: ServicesPage,
});

function ServicesPage() {
  return (
    <>
      <PageHeader
        label="02 — How we help"
        title="Four services, one file."
        intro="Most clients start with a trace and end with a solicitor. Each stage produces a document the next one can use, so the work already done travels with you."
      />
      <section className="bg-surface py-16 lg:py-20">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
          <ServiceCards />
        </div>
      </section>
      <AssessmentCta />
    </>
  );
}