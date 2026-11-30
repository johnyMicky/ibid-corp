import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { NEWS_ITEMS } from "@/data/news";
import { SectionLabel } from "./SectionLabel";
import { NewsCard } from "./NewsCard";

export function NewsSection() {
  return (
    <section id="news" className="scroll-mt-24 bg-surface py-16 lg:py-24">
      <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
        <div className="grid items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionLabel number="05">News</SectionLabel>
            <h2 className="mt-4 font-heading text-[34px] leading-[1.05] tracking-[-0.015em] text-navy lg:text-[46px]">
              From the case files.
            </h2>
            <p className="mt-3 text-[13px] text-navy/55">
              Case updates, enforcement outcomes and recovery notices.
            </p>
          </div>
          <div className="lg:col-span-5 lg:text-right">
            <Link
              to="/news"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-navy transition-colors hover:text-red-500"
            >
              All news
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {NEWS_ITEMS.slice(0, 3).map((item) => (
            <NewsCard key={item.slug} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}