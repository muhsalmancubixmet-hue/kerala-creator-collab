import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Layout, pageMeta, emptyDiscover } from "@/components/marketplace";
import { StandardCreatorPortfolio } from "@/components/standard-portfolio";
import { resolvePublicPortfolio } from "@/services/portfolio-api";

export const Route = createFileRoute("/site/$slug")({
  loader: async ({ params }) => {
    const portfolio = await resolvePublicPortfolio({ slug: params.slug });
    if (!portfolio) {
      throw notFound();
    }
    return portfolio;
  },
  head: ({ loaderData }) =>
    pageMeta(
      loaderData
        ? `${loaderData.title || loaderData.creator.name} — Influencers.com`
        : "Portfolio not found — Influencers.com",
      loaderData?.tagline ||
        loaderData?.creator.bio ||
        "Standardized creator portfolio powered by Influencers.com.",
    ),
  component: PublicSiteBySlugPage,
  notFoundComponent: () => (
    <Layout>
      <div className="page-shell grid min-h-[60vh] place-items-center text-center">
        <div>
          <h1 className="font-display text-4xl font-bold">Portfolio not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This creator portfolio is unpublished or does not exist.
          </p>
          <Button className="mt-6" asChild>
            <Link to="/discover" search={emptyDiscover}>
              Discover creators
            </Link>
          </Button>
        </div>
      </div>
    </Layout>
  ),
});

function PublicSiteBySlugPage() {
  const portfolio = Route.useLoaderData();
  return <StandardCreatorPortfolio data={portfolio} />;
}
