import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Image } from "@/components/ui/image";
import { NEWS_ITEMS } from "@/data/news";

export const Route = createFileRoute("/_site/news/$slug")({
  head: ({ params }) => {
    const item = NEWS_ITEMS.find((entry) => entry.slug === params.slug);
    return {
      meta: [
        { title: `${item ? item.title : "News"} — IBID-CORP` },
        { name: "description", content: item ? item.excerpt : "IBID-CORP news." },
      ],
    };
  },
  component: NewsItemPage,
});

function NewsItemPage() {
  const { slug } = Route.useParams();
  const item = NEWS_ITEMS.find((entry) => entry.slug === slug);

  if (!item) {
    return (
      <div className="mx-auto max-w-[1320px] px-6 py-24 lg:px-10">
        <h1 className="font-heading text-[32px] text-navy">Article not found</h1>
        <p className="mt-3 text-[13px] text-navy/55">This update is no longer available.</p>
        <Link
          to="/news"
          className="mt-6 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand"
        >
          Back to news
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  const related = NEWS_ITEMS.filter((entry) => entry.slug !== item.slug).slice(0, 3);

  return (
    <article>
      <section className="bg-navy pb-12 pt-14 text-white lg:pb-14 lg:pt-16">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
          <Link
            to="/news"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-white/45 hover:text-white/80"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            News
          </Link>
          <p className="mt-6 text-[10px] font-medium uppercase tracking-[0.18em] text-white/40">
            {item.category} · {item.date}
          </p>
          <h1 className="mt-4 max-w-[900px] font-heading text-[32px] leading-[1.1] tracking-[-0.015em] text-white lg:text-[44px]">
            {item.title}
          </h1>
          <p className="mt-5 max-w-[640px] text-[13.5px] leading-[1.75] text-white/60">
            {item.excerpt}
          </p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
          <div className="relative -mt-1 aspect-[16/7] overflow-hidden bg-navy/10">
            <Image src={item.image} alt="" className="h-full w-full object-cover" />
          </div>
        </div>
      </section>

      <section className="bg-white py-14 lg:py-16">
        <div className="mx-auto grid max-w-[1320px] gap-12 px-6 lg:grid-cols-12 lg:gap-16 lg:px-10">
          <div className="lg:col-span-7">
            <div className="space-y-5">
              {item.body.map((paragraph) => (
                <p key={paragraph.slice(0, 24)} className="text-[13.5px] leading-[1.85] text-navy/70">
                  {paragraph}
                </p>
              ))}
            </div>
            <Link
              to="/news"
              className="mt-9 inline-flex items-center gap-1.5 text-[11.5px] text-navy/50 hover:text-navy"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All news
            </Link>
          </div>

          <aside className="lg:col-span-4 lg:col-start-9">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-navy/40">
              More from the case files
            </p>
            <ul className="mt-4 divide-y divide-border border-t border-border">
              {related.map((entry) => (
                <li key={entry.slug}>
                  <Link
                    to="/news/$slug"
                    params={{ slug: entry.slug }}
                    className="group block py-4"
                  >
                    <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-navy/35">
                      {entry.category} · {entry.date}
                    </p>
                    <p className="mt-1.5 font-heading text-[15px] leading-snug text-navy/85 group-hover:text-navy">
                      {entry.title}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>
    </article>
  );
}