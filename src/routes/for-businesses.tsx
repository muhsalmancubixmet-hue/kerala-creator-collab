import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Filter,
  MessageCircle,
  Search,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import hero from "@/assets/creator-studio-hero.jpg";
import { Button } from "@/components/ui/button";
import {
  CreatorCard,
  EmptyState,
  ErrorState,
  Layout,
  LoadingSkeleton,
  SectionHeading,
  pageMeta,
  emptyDiscover,
  BUSINESS_HUB_URL,
} from "@/components/marketplace";
import type { Creator } from "@/types/marketplace";
import {
  getMarketplaceCategories,
  getMarketplaceLocations,
  getMarketplacePaginatedCreators,
} from "@/services/marketplace-api";
import { useMarketplaceAuth } from "@/lib/auth";
const steps = [
  { icon: Search, title: "Find creators", copy: "Search a curated creator community." },
  {
    icon: Filter,
    title: "Filter with intent",
    copy: "Narrow by niche, audience, place and format.",
  },
  { icon: Check, title: "Build a shortlist", copy: "Save the strongest fits for your campaign." },
  {
    icon: MessageCircle,
    title: "Contact directly",
    copy: "Start a clear conversation with context.",
  },
  { icon: Send, title: "Create campaigns", copy: "Publish a brief and invite relevant creators." },
  {
    icon: Users,
    title: "Manage together",
    copy: "Keep collaboration details moving in one place.",
  },
];
export const Route = createFileRoute("/for-businesses")({
  head: () =>
    pageMeta(
      "Influencer Marketing for Businesses — Influencers.com",
      "Find, shortlist and collaborate with creators for credible local campaigns.",
    ),
  component: Business,
});
function Business() {
  const { user, openTargetPortalWithSSO } = useMarketplaceAuth();
  const [liveCreators, setLiveCreators] = useState<Creator[]>([]);
  const [creatorTotal, setCreatorTotal] = useState<number>(0);
  const [categoryTotal, setCategoryTotal] = useState<number>(0);
  const [countryTotal, setCountryTotal] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      getMarketplacePaginatedCreators({ page_size: 3 }),
      getMarketplaceCategories().catch(() => []),
      getMarketplaceLocations().catch(() => []),
    ])
      .then(([creatorsRes, categoriesRes, locationsRes]) => {
        if (!active) return;
        setLiveCreators(creatorsRes?.results?.slice(0, 3) || []);
        setCreatorTotal(creatorsRes?.count || 0);
        setCategoryTotal(categoriesRes.length);
        setCountryTotal(new Set(locationsRes.map((l) => l.countryCode).filter(Boolean)).size);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load featured creators.";
        setError(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retryTick]);

  const leadCreator = liveCreators[0];
  const leadCity = leadCreator?.city || leadCreator?.location?.city || "";

  return (
    <Layout>
      <section className="page-shell grid gap-10 py-12 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
        <div className="min-w-0">
          <p className="eyebrow">For businesses</p>
          <h1 className="font-display text-4xl font-extrabold leading-[1.06] sm:text-5xl lg:text-6xl">
            Global reach. Local influence.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-muted-foreground">
            Find creators who understand your audiences, culture and communities—then move from
            discovery to collaboration without the guesswork.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link to="/discover" search={emptyDiscover}>
                Find Influencers <ArrowRight />
              </Link>
            </Button>
            {user?.role === "BUSINESS" ? (
              <Button
                size="lg"
                variant="outline"
                onClick={() => void openTargetPortalWithSSO("business", "/")}
              >
                Open Business Suite <ArrowRight />
              </Button>
            ) : (
              <Button size="lg" variant="outline" asChild>
                <a href={`${BUSINESS_HUB_URL}/signup`}>Create Business Account</a>
              </Button>
            )}
          </div>
          <div className="mt-8 flex flex-wrap gap-6 text-sm tabular-nums sm:gap-8">
            <span>
              <strong className="block font-display text-2xl">
                {creatorTotal > 0 ? creatorTotal : "Verified"}
              </strong>
              Creators
            </span>
            <span>
              <strong className="block font-display text-2xl">
                {countryTotal > 0 ? countryTotal : "Global"}
              </strong>
              {countryTotal > 0 ? (countryTotal === 1 ? "country" : "countries") : "any city"}
            </span>
            <span>
              <strong className="block font-display text-2xl">
                {categoryTotal > 0 ? categoryTotal : "Curated"}
              </strong>
              niches
            </span>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-xl">
          <img
            src={hero}
            width={1920}
            height={1088}
            alt="A business working with content creators"
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="absolute bottom-2.5 left-2.5 right-2.5 rounded-lg bg-background/95 p-3 shadow-elevated backdrop-blur sm:bottom-4 sm:left-4 sm:right-4 sm:p-4">
            <p className="text-xs font-bold uppercase text-brand">Smart creator match</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              {leadCreator ? (
                <Link
                  to="/creator/$slug"
                  params={{ slug: leadCreator.slug }}
                  className="truncate font-bold hover:text-brand"
                >
                  {[
                    leadCreator.category ? `${leadCreator.category} creators` : "Creators",
                    leadCity,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Link>
              ) : (
                <Link to="/discover" search={emptyDiscover} className="truncate font-bold hover:text-brand">
                  Filter by niche, city & reach
                </Link>
              )}
              <span className="shrink-0 text-sm text-muted-foreground">
                {creatorTotal > 0 ? `${creatorTotal} active` : "Live directory"}
              </span>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-secondary/60 py-20">
        <div className="page-shell">
          <SectionHeading
            eyebrow="From brief to live"
            title="A clearer way to collaborate"
            copy="Everything your team needs to discover creators and start better conversations."
          />
          <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-3">
            {steps.map((s, i) => (
              <article key={s.title} className="bg-background p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand">
                    <s.icon />
                  </span>
                  <span className="font-display text-sm font-extrabold text-muted-foreground">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="mt-8 font-display text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{s.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="page-shell py-20">
        <SectionHeading
          eyebrow="Discovery preview"
          title="See the people behind the reach"
          copy="Compare fit, creative voice, engagement and location before you make contact."
        />
        {loading ? (
          <LoadingSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={() => setRetryTick((t) => t + 1)} />
        ) : liveCreators.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {liveCreators.map((c) => (
              <CreatorCard creator={c} key={c.slug} />
            ))}
          </div>
        )}
      </section>
      <section className="page-shell">
        <div className="rounded-xl bg-ink p-6 text-white sm:p-14">
          <Sparkles className="text-brand" />
          <h2 className="mt-5 max-w-2xl font-display text-3xl font-extrabold sm:text-4xl">
            Your next campaign already has a local voice.
          </h2>
          <p className="mt-4 text-white/75">
            Find it today with a free business profile.
          </p>
          {user?.role === "BUSINESS" ? (
            <Button
              className="mt-7"
              variant="secondary"
              onClick={() => void openTargetPortalWithSSO("business", "/")}
            >
              Open Business Suite <ArrowRight />
            </Button>
          ) : (
            <Button className="mt-7" variant="secondary" asChild>
              <a href={`${BUSINESS_HUB_URL}/signup`}>Create Business Account</a>
            </Button>
          )}
        </div>
      </section>
    </Layout>
  );
}
