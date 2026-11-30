import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPublicContent } from "@/lib/dash-fns";
import { Hero } from "@/components/site/Hero";
import { AssuranceStrip } from "@/components/site/AssuranceStrip";
import { ServicesSection } from "@/components/site/ServicesSection";
import { QuoteBlock } from "@/components/site/QuoteBlock";
import { BoundariesSection } from "@/components/site/BoundariesSection";
import { ResearchSection } from "@/components/site/ResearchSection";
import { NewsSection } from "@/components/site/NewsSection";
import { AssessmentCta } from "@/components/site/AssessmentCta";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_site/")({
  // ?preview=1 renders the administrator's drafts instead of the published values.
  validateSearch: (search) => ({ preview: search?.preview === "1" ? "1" : undefined }),
  component: HomePage,
});

const SECTIONS = {
  hero: Hero,
  assurance: AssuranceStrip,
  services: ServicesSection,
  quote: QuoteBlock,
  boundaries: BoundariesSection,
  research: ResearchSection,
  news: NewsSection,
  assessment: AssessmentCta,
};

const DEFAULT_ORDER = Object.keys(SECTIONS);

function HomePage() {
  const { language } = useI18n();
  const { preview } = Route.useSearch();
  // Same query key as the site layout: one request, shared cache.
  const fetchContent = useServerFn(getPublicContent);
  const { data: content = {} } = useQuery({
    queryKey: preview ? ["public-content", "preview"] : ["public-content"],
    queryFn: () => fetchContent({ data: preview ? { preview: true } : {} }),
    staleTime: preview ? 0 : 60000,
    retry: false,
  });

  const pick = (key) => content?.[key]?.[language] || content?.[key]?.en || "";

  const visible = (key) => {
    const raw = pick(`visibility.${key}`);
    return raw === "" ? true : String(raw).toLowerCase() !== "false";
  };

  const order = pick("landing.section_order")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => SECTIONS[item]);

  const keys = order.length ? order : DEFAULT_ORDER;

  const stats = [1, 2, 3]
    .map((index) => ({ value: pick(`stat.${index}_value`), label: pick(`stat.${index}_label`) }))
    .filter((item) => item.value);

  return (
    <>
      {keys
        .filter((key) => visible(key))
        .map((key) => {
          const Section = SECTIONS[key];
          if (key === "hero") {
            return <Hero key={key} image={pick("landing.hero_image")} stats={stats.length ? stats : undefined} />;
          }
          return <Section key={key} />;
        })}
    </>
  );
}