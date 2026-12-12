import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHost } from "@tanstack/react-start/server";
import { ArrowRight, BadgeCheck, MapPin, Sparkles, Star, Users } from "lucide-react";
import hero from "@/assets/creator-studio-hero.jpg";
import { Button } from "@/components/ui/button";
import {
  CampaignCard,
  CreatorCard,
  EmptyState,
  ErrorState,
  Layout,
  LoadingSkeleton,
  SearchBar,
  SectionHeading,
  pageMeta,
  emptyDiscover,
  CREATOR_HUB_URL,
} from "@/components/marketplace";
import { StandardCreatorPortfolio } from "@/components/standard-portfolio";
import type { Creator, Campaign, Category, Place } from "@/types/marketplace";
import {
  getMarketplaceCampaigns,
  getMarketplacePaginatedCreators,
  getMarketplaceCategories,
  getMarketplaceLocations,
} from "@/services/marketplace-api";
import { resolvePublicPortfolio, type PublicPortfolioData } from "@/services/portfolio-api";
import { getPublicFeed, type PublicSocialPost } from "@/services/social-feed-api";
import { ExploreGridTile } from "@/components/feed-post-card";
import { useMarketplaceAuth } from "@/lib/auth";
import { resolvePortfolioHost } from "@/lib/portfolio-host";

const getIncomingHost = createServerFn({ method: "GET" }).handler(() => {
  return getRequestHost({ xForwardedHost: true });
});

async function resolveCurrentHost(): Promise<string> {
  if (typeof window !== "undefined") {
    return window.location.host;
  }
  return await getIncomingHost();
}

export const Route = createFileRoute("/")({
  loader: async (): Promise<{ portfolio: PublicPortfolioData } | null> => {
    const incomingHost = await resolveCurrentHost();
    const resolved = resolvePortfolioHost(incomingHost);
    if (resolved.mode !== "subdomain") {
      return null;
    }
    const portfolio = await resolvePublicPortfolio({ domain: resolved.host });
    if (!portfolio) {
      throw notFound();
    }
    return { portfolio };
  },
  head: ({ loaderData }) =>
    loaderData?.portfolio
      ? pageMeta(
          `${loaderData.portfolio.title || loaderData.portfolio.creator.name} — Influencers.com`,
          loaderData.portfolio.tagline ||
            loaderData.portfolio.creator.bio ||
            "Standardized creator portfolio powered by Influencers.com.",
        )
      : pageMeta(
          "Influencers.com — Find the right creators",
          "Discover trusted influencers by niche, location, audience, platform and services.",
        ),
  component: IndexRoute,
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

function IndexRoute() {
  const loaderData = Route.useLoaderData();
  if (loaderData?.portfolio) {
    return <StandardCreatorPortfolio data={loaderData.portfolio} />;
  }
  return <Home />;
}

function Home() {
  const { user, openTargetPortalWithSSO } = useMarketplaceAuth();
  const [liveCreators, setLiveCreators] = useState<Creator[]>([]);
  const [totalCreators, setTotalCreators] = useState<number>(0);
  const [liveCampaigns, setLiveCampaigns] = useState<Campaign[]>([]);
  const [liveCategories, setLiveCategories] = useState<Category[]>([]);
  const [livePlaces, setLivePlaces] = useState<Place[]>([]);
  const [liveFeedPosts, setLiveFeedPosts] = useState<PublicSocialPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      getMarketplacePaginatedCreators({ page_size: 8 }),
      getMarketplaceCampaigns(),
      getMarketplaceCategories(),
      getMarketplaceLocations(),
      getPublicFeed({ page: 1 }).catch(() => ({ results: [] as PublicSocialPost[] })),
    ])
      .then(([creatorsRes, campaignsRes, categoriesRes, placesRes, feedRes]) => {
        if (!active) return;
        setLiveCreators(creatorsRes?.results || []);
        setTotalCreators(creatorsRes?.count || 0);
        setLiveCampaigns(campaignsRes || []);
        setLiveCategories(categoriesRes || []);
        setLivePlaces(placesRes || []);
        setLiveFeedPosts(feedRes?.results || []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to connect to the backend server.";
        setError(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retryTick]);

  const loadData = () => setRetryTick((t) => t + 1);
  const countryCount = new Set(livePlaces.map((p) => p.countryCode).filter(Boolean)).size;

  return (
    <Layout>
      <section className="page-shell pt-5">
        <div className="relative min-h-[600px] overflow-hidden rounded-xl bg-ink sm:min-h-[650px]">
          <img
            src={hero}
            alt="Creators producing a campaign in a bright studio"
            width={1920}
            height={1088}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/58 to-ink/10" />
          <div className="relative z-10 flex min-h-[600px] max-w-2xl flex-col justify-center px-6 py-16 text-white sm:min-h-[650px] sm:px-12">
            <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-white/75">
              <Sparkles className="size-4 text-brand" /> The creator marketplace
            </p>
            <h1 className="font-display text-4xl font-extrabold leading-[1.04] tracking-normal sm:text-6xl lg:text-7xl">
              Find the right influencer for your brand
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/75 sm:text-lg">
              Discover creators by niche, city, audience, platform and services—then build
              collaborations anywhere in the world.
            </p>
            <div className="mt-8">
              <SearchBar large />
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button size="lg" variant="secondary" asChild>
                <Link to="/discover" search={emptyDiscover}>
                  Discover Influencers <ArrowRight />
                </Link>
              </Button>
              {user ? (
                <Button
                  size="lg"
                  variant="footer"
                  onClick={() =>
                    void openTargetPortalWithSSO(
                      user.role === "BUSINESS" ? "business" : "creator",
                      "/",
                    )
                  }
                >
                  {user.role === "BUSINESS" ? "Open Business Suite" : "Open Creator Hub"}{" "}
                  <ArrowRight />
                </Button>
              ) : (
                <Button size="lg" variant="footer" asChild>
                  <a href={`${CREATOR_HUB_URL}/signup`}>Join as Influencer</a>
                </Button>
              )}
            </div>
            <div className="mt-9 flex flex-wrap gap-5 text-xs text-white/70">
              <span className="flex items-center gap-2">
                <BadgeCheck className="size-4 text-brand" /> Verified profiles
              </span>
              <span className="flex items-center gap-2">
                <Users className="size-4 text-brand" />{" "}
                {totalCreators > 0
                  ? `${totalCreators} ${totalCreators === 1 ? "creator" : "creators"}`
                  : "Live creator directory"}
              </span>
              <span className="flex items-center gap-2">
                <Star className="size-4 text-brand" /> Direct brand collaborations
              </span>
            </div>
          </div>
        </div>
      </section>

      {(loading || error || liveFeedPosts.length > 0) && (
        <section className="page-shell pt-14 pb-4">
          <SectionHeading
            eyebrow="Creator x Brand Collabs"
            title="Latest showcase reels & posts"
            copy="Fresh brand collaborations and creator reels from across Kerala."
            action={
              <Button variant="outline" asChild>
                <Link to="/feed">
                  Explore full feed <ArrowRight />
                </Link>
              </Button>
            }
          />
          {loading ? (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((x) => (
                <div key={x} className="aspect-[4/5] animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={loadData} />
          ) : (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {liveFeedPosts.slice(0, 4).map((post) => (
                <ExploreGridTile key={post.id} post={post} />
              ))}
            </div>
          )}
        </section>
      )}

      <section className="page-shell py-20">
        <SectionHeading
          eyebrow="Featured voices"
          title="Creators worth discovering"
          copy="Distinctive storytellers with engaged communities everywhere."
          action={
            <Button variant="ghost" asChild>
              <Link to="/discover" search={emptyDiscover}>
                View all <ArrowRight />
              </Link>
            </Button>
          }
        />
        {loading ? (
          <LoadingSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : liveCreators.length === 0 ? (
          <EmptyState
            action={
              <Button variant="outline" asChild>
                <Link to="/discover" search={emptyDiscover}>
                  Browse creator directory
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="no-scrollbar -mx-4 flex snap-x gap-5 overflow-x-auto px-4 pb-6 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-4">
            {liveCreators.slice(0, 4).map((c) => (
              <div key={c.slug} className="min-w-[82vw] snap-start sm:min-w-0">
                <CreatorCard creator={c} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-secondary/60 py-20">
        <div className="page-shell">
          <SectionHeading
            eyebrow="Browse by niche"
            title="Every kind of influence"
            copy="From home kitchens to gaming rooms, discover creators your audience already trusts."
          />
          {loading ? (
            <LoadingSkeleton variant="category" count={5} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadData} />
          ) : liveCategories.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-background/60 p-8 text-center">
              <p className="text-sm text-muted-foreground">No categories available right now.</p>
              <Button variant="outline" size="sm" className="mt-4" asChild>
                <Link to="/discover" search={emptyDiscover}>
                  Explore all creators
                </Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {liveCategories.slice(0, 10).map((c, i) => (
                <Link
                  key={c.name}
                  to="/discover"
                  search={{ ...emptyDiscover, category: c.name }}
                  className="group rounded-lg border border-border bg-background p-4 transition hover:-translate-y-1 hover:shadow-elevated"
                >
                  <div className="mb-7 flex items-center justify-between">
                    <span className="grid size-9 place-items-center rounded-full bg-brand-soft text-sm font-extrabold text-brand">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-brand" />
                  </div>
                  <h3 className="truncate font-display font-bold">{c.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {c.creator_count ?? 0} creators
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="page-shell py-20">
        <SectionHeading
          eyebrow="Discover worldwide"
          title="Find creators near you — or anywhere"
          copy="Pick a city to see creators within 50 km, or open the map to explore the world."
        />
        <div className="grid overflow-hidden rounded-xl bg-ink text-white md:grid-cols-[1.1fr_.9fr]">
          <div className="p-7 sm:p-10">
            {loading ? (
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 8 }, (_, idx) => (
                  <span
                    key={idx}
                    className="h-9 w-28 animate-pulse rounded-full bg-white/10"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="space-y-3 text-sm text-white/75">
                <p>Could not load city highlights right now.</p>
                <Button type="button" variant="footer" size="sm" onClick={loadData}>
                  Retry locations
                </Button>
              </div>
            ) : livePlaces.length === 0 ? (
              <p className="text-sm text-white/75">
                Explore creators across regions using the interactive world map.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {livePlaces.slice(0, 10).map((p, i) => (
                  <Link
                    key={p.id}
                    to="/discover"
                    search={{ ...emptyDiscover, location: p.id, radius: 50 }}
                    className={`rounded-full border px-4 py-2 text-sm transition hover:bg-white hover:text-ink ${i < 3 ? "border-brand bg-brand text-white" : "border-white/20"}`}
                  >
                    <MapPin className="mr-1 inline size-3" />
                    {p.city}, {p.countryCode}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="flex min-h-72 items-end bg-gradient-to-br from-brand via-brand to-success p-6 sm:p-8">
            <div>
              <p className="font-display text-3xl font-extrabold sm:text-4xl lg:text-5xl">
                {countryCount > 0
                  ? `${countryCount} ${countryCount === 1 ? "country" : "countries"}`
                  : "Global reach"}
              </p>
              <p className="mt-2 max-w-xs text-sm text-white/80">
                Any city, any language, any platform. One place to find the right match.
              </p>
              <Button className="mt-5" variant="secondary" asChild>
                <Link to="/discover" search={{ ...emptyDiscover, view: "map" }}>
                  Open world map <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell py-10">
        <SectionHeading
          eyebrow="Open opportunities"
          title="Campaigns looking for creators"
          action={
            <Button variant="outline" asChild>
              <Link to="/campaigns">See all campaigns</Link>
            </Button>
          }
        />
        {loading ? (
          <LoadingSkeleton variant="campaign" count={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : liveCampaigns.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
            <p>No open campaigns at the moment.</p>
            <Button variant="outline" size="sm" className="mt-4" asChild>
              <Link to="/campaigns">View campaigns board</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {liveCampaigns.slice(0, 3).map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        )}
      </section>

      <section className="page-shell py-20">
        <div className="grid gap-6 rounded-xl bg-brand-soft p-8 sm:p-12 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="eyebrow">Ready when you are</p>
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
              Build your next collaboration.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Whether you are a local business or the next great creator, start here.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/for-businesses">I'm a business</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/for-influencers">I'm a creator</Link>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
}
