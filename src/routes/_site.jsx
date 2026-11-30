import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPublicContent } from "@/lib/dash-fns";
import { AlertBanner } from "@/components/site/AlertBanner";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

const FALLBACK_TITLE = "IBID-CORP — Trace the money. Build the case.";
const FALLBACK_DESCRIPTION =
  "IBID-CORP is a private-contract research practice. We reconstruct where investment funds went and prepare the evidence banks, exchanges and solicitors act on.";

export const Route = createFileRoute("/_site")({
  // Published SEO values for the document head. A content lookup never breaks a page.
  loader: () => getPublicContent({ data: {} }).catch(() => ({})),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.["seo.title"]?.en || FALLBACK_TITLE },
      { name: "description", content: loaderData?.["seo.description"]?.en || FALLBACK_DESCRIPTION },
    ],
  }),
  component: SiteLayout,
});

function SiteLayout() {
  // Published values load in the browser; the page renders its own copy first,
  // so a content lookup can never take the public site down.
  const fetchContent = useServerFn(getPublicContent);
  const { data: content = {} } = useQuery({
    queryKey: ["public-content"],
    queryFn: () => fetchContent({ data: {} }),
    staleTime: 60000,
    retry: false,
  });

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background">
      <AlertBanner content={content} />
      <SiteHeader content={content} />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter content={content} />
    </div>
  );
}