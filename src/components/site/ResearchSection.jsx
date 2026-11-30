import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { RESEARCH_REPORTS } from "@/data/research";
import { SectionLabel } from "./SectionLabel";
import { ResearchTable } from "./ResearchTable";

export function ResearchSection() {
  return (
    <section id="research" className="scroll-mt-24 bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
        <div className="grid items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionLabel number="04">Research</SectionLabel>
            <h2 className="mt-4 font-heading text-[34px] leading-[1.05] tracking-[-0.015em] text-navy lg:text-[46px]">
              Research library.
            </h2>
          </div>
          <div className="flex flex-col gap-3 lg:col-span-5 lg:items-end">
            <p className="max-w-[380px] text-[13px] leading-relaxed text-navy/55 lg:text-right">
              Method notes, jurisdiction briefs and exposure studies, published for clients and
              their counsel.
            </p>
            <Link
              to="/research"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-navy transition-colors hover:text-red-500"
            >
              All research
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-9">
          <ResearchTable reports={RESEARCH_REPORTS.slice(0, 5)} />
        </div>
      </div>
    </section>
  );
}