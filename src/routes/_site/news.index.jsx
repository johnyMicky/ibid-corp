import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/site/PageHeader";
import { NewsCard } from "@/components/site/NewsCard";
import { NEWS_ITEMS } from "@/data/news";

export const Route = createFileRoute("/_site/news/")({
  head: () => ({
    meta: [
      { title: "News — IBID-CORP" },
      {
        name: "description",
        content:
          "Case updates, enforcement outcomes and recovery notices from IBID-CORP.",
      },
    ],
  }),
  component: NewsPage,
});

function NewsPage() {
  return (
    <>
      <PageHeader
        label="05 — News"
        title="From the case files."
        intro="Case updates, enforcement outcomes and recovery notices. We publish outcomes, including the ones that ended without a recovery."
      />
      <section className="bg-surface py-14 lg:py-16">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {NEWS_ITEMS.map((item) => (
              <NewsCard key={item.slug} item={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}