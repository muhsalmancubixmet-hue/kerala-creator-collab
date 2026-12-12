import { useCallback, useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { Bookmark, Film, ImageIcon, Search, Sparkles, TrendingUp, Users, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExploreGridTile } from "@/components/feed-post-card";
import { ErrorState, Layout, SectionHeading, pageMeta } from "@/components/marketplace";
import { useMarketplaceAuth } from "@/lib/auth";
import { getPublicFeed, type PublicSocialPost } from "@/services/social-feed-api";

const feedSearchSchema = z.object({
  filter: fallback(z.enum(["ALL", "REEL", "IMAGE", "COLLAB", "SAVED"]), "ALL").default("ALL"),
  sort: fallback(z.enum(["recent", "trending"]), "recent").default("recent"),
  q: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/feed")({
  validateSearch: zodValidator(feedSearchSchema),
  head: () =>
    pageMeta(
      "Explore Feed & Collab Reels — Influencers.com",
      "Watch Creator reels, brand collaborations, and curated creative campaigns across Kerala & worldwide.",
    ),
  component: ExploreFeedPage,
});

function ExploreFeedPage() {
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/feed" });
  const { isAuthenticated, savedPosts, openLoginModal } = useMarketplaceAuth();
  const filter = s.filter;
  const sort = s.sort;
  const [search, setSearch] = useState(s.q);
  const [posts, setPosts] = useState<PublicSocialPost[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearch(s.q);
  }, [s.q]);

  const updateFeedSearch = useCallback(
    (patch: Partial<z.infer<typeof feedSearchSchema>>) => {
      void navigate({
        search: (prev) => ({ ...prev, ...patch }),
        replace: true,
      });
    },
    [navigate],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = search.trim();
      if (trimmed !== s.q) {
        updateFeedSearch({ q: trimmed });
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [search, s.q, updateFeedSearch]);

  const loadFeed = useCallback(
    async (targetPage: number, append: boolean) => {
      setError(null);
      if (filter === "SAVED") {
        setPosts(isAuthenticated ? savedPosts : []);
        setHasNext(false);
        setLoading(false);
        return;
      }

      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        const res = await getPublicFeed({
          ...(filter === "REEL" ? { type: "REEL" } : {}),
          ...(filter === "IMAGE" ? { type: "IMAGE" } : {}),
          ...(filter === "COLLAB" ? { collab_only: true } : {}),
          ...(s.q.trim() ? { q: s.q.trim() } : {}),
          sort,
          page: targetPage,
        });
        setPosts((prev) => (append ? [...prev, ...(res.results || [])] : res.results || []));
        setHasNext(Boolean(res.next));
        setPage(targetPage);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Unable to load explore feed.";
        if (append) {
          toast.error(msg);
        } else {
          setPosts([]);
          setError(msg);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filter, sort, s.q, isAuthenticated, savedPosts],
  );

  useEffect(() => {
    void loadFeed(1, false);
  }, [loadFeed]);

  const activeSearchParams = {
    filter,
    sort,
    ...(s.q.trim() ? { q: s.q.trim() } : {}),
  };

  const clearFilters = () => {
    setSearch("");
    updateFeedSearch({ filter: "ALL", sort: "recent", q: "" });
  };

  return (
    <Layout>
      <section className="page-shell py-8">
        <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow="Creator x Brand Showcase"
            title="Explore Feed & Reels"
            copy="Click any post or reel to watch, inspect creator links, and scroll through the showcase feed."
          />

          <div className="flex w-full max-w-md flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search posts, creators, or hashtags"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search @handle, brand, hashtag..."
                className="pl-9 pr-8"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear feed search"
                  onClick={() => {
                    setSearch("");
                    updateFeedSearch({ q: "" });
                  }}
                  className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
            <Button
              type="button"
              variant={sort === "trending" ? "default" : "outline"}
              size="sm"
              aria-pressed={sort === "trending"}
              aria-label={`Sort: ${sort === "trending" ? "Trending" : "Recent"}. Click to switch.`}
              onClick={() =>
                updateFeedSearch({ sort: sort === "trending" ? "recent" : "trending" })
              }
            >
              <TrendingUp className="size-4" />
              Sort: {sort === "trending" ? "Trending" : "Recent"}
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 no-scrollbar sm:mt-5 sm:flex-wrap sm:overflow-visible">
          <Button
            type="button"
            size="sm"
            className="shrink-0"
            aria-pressed={filter === "ALL"}
            variant={filter === "ALL" ? "default" : "outline"}
            onClick={() => updateFeedSearch({ filter: "ALL" })}
          >
            <Sparkles className="size-4" /> All Posts
          </Button>
          <Button
            type="button"
            size="sm"
            className="shrink-0"
            aria-pressed={filter === "COLLAB"}
            variant={filter === "COLLAB" ? "default" : "outline"}
            onClick={() => updateFeedSearch({ filter: "COLLAB" })}
          >
            <Users className="size-4" /> Creator × Brand Collabs
          </Button>
          <Button
            type="button"
            size="sm"
            className="shrink-0"
            aria-pressed={filter === "REEL"}
            variant={filter === "REEL" ? "default" : "outline"}
            onClick={() => updateFeedSearch({ filter: "REEL" })}
          >
            <Film className="size-4" /> Reels & Videos
          </Button>
          <Button
            type="button"
            size="sm"
            className="shrink-0"
            aria-pressed={filter === "IMAGE"}
            variant={filter === "IMAGE" ? "default" : "outline"}
            onClick={() => updateFeedSearch({ filter: "IMAGE" })}
          >
            <ImageIcon className="size-4" /> Photos
          </Button>
          <Button
            type="button"
            size="sm"
            className="shrink-0"
            aria-pressed={filter === "SAVED"}
            variant={filter === "SAVED" ? "default" : "outline"}
            onClick={() => updateFeedSearch({ filter: "SAVED" })}
          >
            <Bookmark className="size-4" /> Saved
          </Button>
        </div>

        <div className="mt-4 sm:mt-6">
          {loading ? (
            <div className="-mx-4 grid grid-cols-3 gap-0.5 sm:mx-0 sm:gap-3 lg:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                <div key={i} className="aspect-[4/5] animate-pulse bg-muted sm:rounded-lg" />
              ))}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadFeed(1, false)} />
          ) : posts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <Sparkles className="mx-auto size-8 text-brand" />
              <h3 className="mt-3 font-display text-xl font-bold">No showcase posts found</h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                {filter === "SAVED"
                  ? isAuthenticated
                    ? "Tap Save on any Reel or Collab Post to bookmark it here to your account."
                    : "Sign in to view and manage your saved reels and collaborations."
                  : "Creators and Brands publishing from Creator Hub or Business Suite appear here instantly."}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {filter === "SAVED" && !isAuthenticated && (
                  <Button
                    size="sm"
                    onClick={() =>
                      openLoginModal({
                        initialPortal: "business",
                        reason: "Sign in to view your bookmarked reels & posts.",
                      })
                    }
                  >
                    Sign in to View Saved
                  </Button>
                )}
                {(filter !== "ALL" || s.q) && (
                  <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Instagram Explore-Style Compact Tile Grid (3-col flush on mobile, 4-col on desktop) */}
              <div className="-mx-4 grid grid-cols-3 gap-0.5 sm:mx-0 sm:gap-3 lg:grid-cols-4">
                {posts.map((post) => (
                  <ExploreGridTile
                    key={post.id}
                    post={post}
                    feedSearchParams={activeSearchParams}
                  />
                ))}
              </div>
              {hasNext && (
                <div className="mt-8 text-center">
                  <Button
                    variant="outline"
                    disabled={loadingMore}
                    onClick={() => void loadFeed(page + 1, true)}
                  >
                    {loadingMore ? "Loading more..." : "Load More Posts"}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </Layout>
  );
}
