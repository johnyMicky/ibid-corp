import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/site/PageHeader";
import { ResearchTable } from "@/components/site/ResearchTable";
import { RESEARCH_REPORTS, RESEARCH_TOPICS } from "@/data/research";

export const Route = createFileRoute("/_site/research/")({
  validateSearch: (search) => ({
    topic: typeof search.topic === "string" && search.topic ? search.topic : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Research library — IBID-CORP" },
      {
        name: "description",
        content:
          "Method notes, jurisdiction briefs and market exposure studies published by IBID-CORP for clients and their counsel.",
      },
    ],
  }),
  component: ResearchPage,
});

function ResearchPage() {
  const { topic } = Route.useSearch();
  const active = topic ?? "All";
  const reports =
    active === "All" ? RESEARCH_REPORTS : RESEARCH_REPORTS.filter((item) => item.topic === active);

  return (
    <>
      <PageHeader
        label="04 — Research"
        title="Research library."
        intro="Method notes, jurisdiction briefs and exposure studies, published for clients and their counsel. Everything we learn on a file that is not confidential ends up here."
      />

      <section className="bg-white py-14 lg:py-16">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
          <div className="flex flex-wrap items-center gap-2 border-b border-border pb-5">
            {RESEARCH_TOPICS.map((option) => {
              const isActive = option === active;
              return (
                <Link
                  key={option}
                  to="/research"
                  search={{ topic: option === "All" ? undefined : option }}
                  className={`rounded-[3px] border px-3 py-1.5 text-[11.5px] transition-colors ${
                    isActive
                      ? "border-navy bg-navy text-white"
                      : "border-border text-navy/60 hover:border-navy/30 hover:text-navy"
                  }`}
                >
                  {option}
                </Link>
              );
            })}
            <span className="ml-auto text-[11px] tabular-nums text-navy/40">
              {reports.length} {reports.length === 1 ? "report" : "reports"}
            </span>
          </div>

          <div className="mt-2">
            {reports.length ? (
              <ResearchTable reports={reports} />
            ) : (
              <p className="py-12 text-[13px] text-navy/55">
                No reports in this topic yet. Try another filter.
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}