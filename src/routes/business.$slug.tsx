import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { BadgeCheck, Building2, MapPin, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedPostCard } from "@/components/feed-post-card";
import { Layout, SectionHeading, pageMeta } from "@/components/marketplace";
import { useMarketplaceAuth } from "@/lib/auth";
import { getPublicBusinessShowcase } from "@/services/social-feed-api";

export const Route = createFileRoute("/business/$slug")({
  loader: async ({ params }) => {
    const data = await getPublicBusinessShowcase(params.slug);
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) =>
    pageMeta(
      loaderData
        ? `${loaderData.business.company_name} (@${loaderData.business.handle}) — Influencers.com`
        : "Brand not found — Influencers.com",
      loaderData?.business.about || "View verified creator collaborations and brand showcases.",
    ),
  component: BusinessShowcasePage,
  notFoundComponent: () => (
    <Layout>
      <div className="page-shell grid min-h-[60vh] place-items-center text-center">
        <div>
          <h1 className="font-display text-4xl font-bold">Brand showcase not found</h1>
          <Button className="mt-6" asChild>
            <Link to="/feed">Explore Feed</Link>
          </Button>
        </div>
      </div>
    </Layout>
  ),
});

function BusinessShowcasePage() {
  const data = Route.useLoaderData();
  const { business, results: posts } = data;
  const { user, openTargetPortalWithSSO } = useMarketplaceAuth();
  const isBusinessRole = user?.role === "BUSINESS";

  return (
    <Layout>
      <section className="border-b border-border bg-secondary/40 py-12">
        <div className="page-shell flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <img
              src={
                business.logo_url ||
                `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(business.company_name)}`
              }
              alt={business.company_name}
              onError={(e) => {
                const fallback = `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(business.company_name)}`;
                if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
              }}
              className="size-14 shrink-0 rounded-2xl border border-border bg-card object-cover shadow-sm sm:size-20"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="break-words font-display text-2xl font-extrabold sm:text-3xl">{business.company_name}</h1>
                {business.verified && <BadgeCheck className="size-5 shrink-0 text-brand" />}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                {business.handle && (
                  <span className="font-semibold text-foreground">@{business.handle}</span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Building2 className="size-3.5" /> {business.business_type}
                </span>
                {business.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" /> {business.city}
                  </span>
                )}
              </p>
              {business.about && (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {business.about}
                </p>
              )}
            </div>
          </div>

          {isBusinessRole ? (
            <Button
              className="shrink-0"
              onClick={() => void openTargetPortalWithSSO("business", "/posts")}
            >
              Manage Brand Posts
            </Button>
          ) : (
            <Button className="shrink-0" asChild>
              <Link to="/campaigns">View Open Campaigns</Link>
            </Button>
          )}
        </div>
      </section>

      <section className="page-shell py-12">
        <SectionHeading
          eyebrow="Creator x Brand Showcase"
          title="Accepted Collaborations & Brand Posts"
          copy={`Official posts & creator collaborations approved by @${business.handle || business.company_name}.`}
        />

        {posts.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-border p-12 text-center">
            <Sparkles className="mx-auto size-7 text-brand" />
            <p className="mt-2 text-sm text-muted-foreground">
              No public collab posts approved by {business.company_name} yet.
            </p>
            <Button variant="outline" size="sm" className="mt-4" asChild>
              <Link to="/feed">Explore Feed</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <FeedPostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </section>
    </Layout>
  );
}
