import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

export function AssessmentCta() {
  return (
    <section className="border-t border-border bg-white py-16 lg:py-20">
      <div className="mx-auto grid max-w-[1320px] items-center gap-8 px-6 lg:grid-cols-12 lg:px-10">
        <div className="lg:col-span-8">
          <h2 className="font-heading text-[30px] leading-[1.08] tracking-[-0.015em] text-navy lg:text-[40px]">
            Start with a written assessment.
          </h2>
          <p className="mt-4 max-w-[560px] text-[13px] leading-[1.75] text-navy/55">
            Tell us what happened and what you have. We come back within five business days with
            what we can trace, what it would cost, and what we would need from you.
          </p>
        </div>
        <div className="lg:col-span-4 lg:text-right">
          <Link
            to="/"
            hash="claim"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-7 text-[13px] font-medium text-white transition hover:brightness-95"
          >
            Request an assessment
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}