import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bookmark, Film, ImageIcon, Search, Sparkles, TrendingUp, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExploreGridTile } from "@/components/feed-post-card";
import { Layout, SectionHeading, pageMeta } from "@/components/marketplace";
import { useMarketplaceAuth } from "@/lib/auth";
import { getPublicFeed, type PublicSocialPost } from "@/services/social-feed-api";

export const Route = createFileRoute("/feed")({
  head: () =>
    pageMeta(
      "Explore Feed & Collab Reels — Influencers.com",
      "Watch Creator reels, brand collaborations, and curated creative campaigns across Kerala & worldwide.",
    ),
  component: ExploreFeedPage,
});

function ExploreFeedPage() {
  const { isAuthenticated, savedPosts, openLoginModal } = useMarketplaceAuth();
  const [filter, setFilter] = useState<"ALL" | "REEL" | "IMAGE" | "COLLAB" | "SAVED">("ALL");
  const [sort, setSort] = useState<"recent" | "trending">("recent");
  const [search, setSearch] = useState("");
  const [posts, setPosts] = useState<PublicSocialPost[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadFeed = useCallback(
    async (targetPage: number, append: boolean) => {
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
          ...(search.trim() ? { q: search.trim() } : {}),
          sort,
          page: targetPage,
        });
        setPosts((prev) => (append ? [...prev, ...(res.results || [])] : res.results || []));
        setHasNext(Boolean(res.next));
        setPage(targetPage);
      } catch {
        if (!append) setPosts([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filter, sort, search, isAuthenticated, savedPosts],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadFeed(1, false);
    }, 180);
    return () => clearTimeout(timer);
  }, [loadFeed]);

  const activeSearchParams = {
    filter,
    sort,
    ...(search.trim() ? { q: search.trim() } : {}),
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

          <div className="flex w-full max-w-sm items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search @handle, brand, hashtag..."
                className="pl-9"
              />
            </div>
            <Button
              variant={sort === "trending" ? "default" : "outline"}
              size="sm"
              onClick={() => setSort((s) => (s === "trending" ? "recent" : "trending"))}
            >
              <TrendingUp className="size-4" />
              {sort === "trending" ? "Trending" : "Recent"}
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 no-scrollbar sm:mt-5 sm:flex-wrap sm:overflow-visible">
          <Button
            size="sm"
            className="shrink-0"
            variant={filter === "ALL" ? "default" : "outline"}
            onClick={() => setFilter("ALL")}
          >
            <Sparkles className="size-4" /> All Posts
          </Button>
          <Button
            size="sm"
            className="shrink-0"
            variant={filter === "COLLAB" ? "default" : "outline"}
            onClick={() => setFilter("COLLAB")}
          >
            <Users className="size-4" /> Creator × Brand Collabs
          </Button>
          <Button
            size="sm"
            className="shrink-0"
            variant={filter === "REEL" ? "default" : "outline"}
            onClick={() => setFilter("REEL")}
          >
            <Film className="size-4" /> Reels & Videos
          </Button>
          <Button
            size="sm"
            className="shrink-0"
            variant={filter === "IMAGE" ? "default" : "outline"}
            onClick={() => setFilter("IMAGE")}
          >
            <ImageIcon className="size-4" /> Photos
          </Button>
          <Button
            size="sm"
            className="shrink-0"
            variant={filter === "SAVED" ? "default" : "outline"}
            onClick={() => setFilter("SAVED")}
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
          ) : posts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <Sparkles className="mx-auto size-8 text-brand" />
              <h3 className="mt-3 font-display text-xl font-bold">No showcase posts found</h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                {filter === "SAVED"
                  ? isAuthenticated
                    ? "Tap Save on any Reel or Collab Post to bookmark it here to your account."
                    : "Sign in to view and manage your saved reels and collaborations."
                  : "Creators and Brands publishing from Creator Hub (8080) or Business Suite (8083) appear here instantly."}
              </p>
              {filter === "SAVED" && !isAuthenticated && (
                <Button
                  size="sm"
                  className="mt-4"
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
