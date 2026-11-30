import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

export function ResearchTable({ reports }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left">
        <thead className="hidden md:table-header-group">
          <tr>
            <th className="w-[46%] border-b border-border py-3 pr-6 text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/35">
              Report
            </th>
            <th className="border-b border-border px-4 py-3 text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/35">
              Topic
            </th>
            <th className="border-b border-border px-4 py-3 text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/35">
              Jurisdiction
            </th>
            <th className="border-b border-border px-4 py-3 text-[9px] font-semibold uppercase tracking-[0.16em] text-navy/35">
              Published
            </th>
            <th className="w-10 border-b border-border" />
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <tr
              key={report.slug}
              className="group border-b border-border transition-colors hover:bg-slate-50"
            >
              <td className="py-4 pr-6 align-top">
                <Link
                  to="/research/$slug"
                  params={{ slug: report.slug }}
                  className="font-heading text-[16.5px] leading-snug text-navy transition-colors group-hover:text-red-500 lg:text-[18px]"
                >
                  {report.title}
                </Link>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9.5px] uppercase tracking-[0.12em] text-navy/35 md:hidden">
                  <span>{report.topic}</span>
                  <span className="text-navy/20">·</span>
                  <span>{report.jurisdiction}</span>
                  <span className="text-navy/20">·</span>
                  <span>{report.date}</span>
                </div>
              </td>
              <td className="hidden px-4 py-4 align-top text-[12px] text-navy/55 md:table-cell">
                {report.topic}
              </td>
              <td className="hidden px-4 py-4 align-top text-[12px] text-navy/55 md:table-cell">
                {report.jurisdiction}
              </td>
              <td className="hidden px-4 py-4 align-top text-[12px] tabular-nums text-navy/55 md:table-cell">
                {report.date}
              </td>
              <td className="py-4 pl-2 align-top">
                <ArrowUpRight className="ml-auto h-4 w-4 text-navy/20 transition-colors group-hover:text-red-500" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}