import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { RESEARCH_REPORTS } from "@/data/research";

export const Route = createFileRoute("/_site/research/$slug")({
  head: ({ params }) => {
    const report = RESEARCH_REPORTS.find((item) => item.slug === params.slug);
    return {
      meta: [
        { title: `${report ? report.title : "Research"} — IBID-CORP` },
        {
          name: "description",
          content: report ? report.summary : "IBID-CORP library.",
        },
      ],
    };
  },
  component: ResearchReportPage,
});

function ResearchReportPage() {
  const { slug } = Route.useParams();
  const report = RESEARCH_REPORTS.find((item) => item.slug === slug);

  if (!report) {
    return (
      <div className="mx-auto max-w-[1320px] px-6 py-24 lg:px-10">
        <h1 className="font-heading text-[32px] text-navy">Report not found</h1>
        <p className="mt-3 text-[13px] text-navy/55">This report is no longer available.</p>
        <Link
          to="/research"
          className="mt-6 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand"
        >
          Back to the library
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  const related = RESEARCH_REPORTS.filter(
    (item) => item.topic === report.topic && item.slug !== report.slug,
  ).slice(0, 3);

  return (
    <>
      <PageHeader label={`${report.topic} — Research`} title={report.title}>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px] font-medium uppercase tracking-[0.16em] text-white/40">
          <span>{report.jurisdiction}</span>
          <span className="text-white/15">·</span>
          <span>{report.date}</span>
          <span className="text-white/15">·</span>
          <span>{report.pages} pages</span>
        </div>
      </PageHeader>

      <section className="bg-white py-14 lg:py-16">
        <div className="mx-auto grid max-w-[1320px] gap-12 px-6 lg:grid-cols-12 lg:gap-16 lg:px-10">
          <article className="lg:col-span-7">
            <p className="font-heading text-[20px] leading-[1.55] text-navy lg:text-[22px]">
              {report.summary}
            </p>
            <div className="mt-7 space-y-5 border-t border-border pt-7">
              {report.body.map((paragraph) => (
                <p key={paragraph.slice(0, 24)} className="text-[13.5px] leading-[1.85] text-navy/70">
                  {paragraph}
                </p>
              ))}
            </div>
            <Link
              to="/research"
              className="mt-9 inline-flex items-center gap-1.5 text-[11.5px] text-navy/50 hover:text-navy"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All research
            </Link>
          </article>

          <aside className="lg:col-span-4 lg:col-start-9">
            <div className="rounded-[4px] bg-surface p-6">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-navy/40">
                About this note
              </p>
              <dl className="mt-4 space-y-3 text-[12px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-navy/45">Topic</dt>
                  <dd className="text-navy">{report.topic}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy/45">Jurisdiction</dt>
                  <dd className="text-navy">{report.jurisdiction}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy/45">Published</dt>
                  <dd className="text-navy">{report.date}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy/45">Length</dt>
                  <dd className="text-navy">{report.pages} pages</dd>
                </div>
              </dl>
              <Link
                to="/"
                hash="claim"
                className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[3px] bg-brand text-[12.5px] font-medium text-white transition hover:brightness-95"
              >
                Request an assessment
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {related.length > 0 && (
              <div className="mt-8">
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-navy/40">
                  More on {report.topic.toLowerCase()}
                </p>
                <ul className="mt-4 divide-y divide-border border-t border-border">
                  {related.map((item) => (
                    <li key={item.slug}>
                      <Link
                        to="/research/$slug"
                        params={{ slug: item.slug }}
                        className="block py-3.5 font-heading text-[14.5px] leading-snug text-navy/80 hover:text-navy"
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}