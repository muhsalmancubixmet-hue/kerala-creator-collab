import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BadgeCheck,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Link2,
  MapPin,
  Share2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RenderCaptionWithMentions, actorRoute } from "@/components/feed-post-card";
import { Layout, pageMeta } from "@/components/marketplace";
import {
  formatPublicTimestamp,
  getPublicFeed,
  getPublicPostDetail,
  getSessionSavedPosts,
  isSessionPostSaved,
  toggleSessionPostSave,
  trackPublicPostMetric,
  type PublicSocialPost,
} from "@/services/social-feed-api";

type ViewerSearch = {
  filter?: string;
  sort?: string;
  q?: string;
};

export const Route = createFileRoute("/post/$postId")({
  validateSearch: (raw: Record<string, unknown>): ViewerSearch => ({
    ...(typeof raw["filter"] === "string" ? { filter: raw["filter"] } : {}),
    ...(typeof raw["sort"] === "string" ? { sort: raw["sort"] } : {}),
    ...(typeof raw["q"] === "string" ? { q: raw["q"] } : {}),
  }),
  loader: async ({ params }) => {
    const post = await getPublicPostDetail(params.postId);
    if (!post) throw notFound();
    return post;
  },
  head: ({ loaderData }) => {
    const firstSlide = loaderData?.media_items?.[0];
    const ogImage =
      firstSlide?.thumbnail_url ||
      (firstSlide?.media_type === "IMAGE" ? firstSlide.media_url : undefined);
    const meta = pageMeta(
      loaderData
        ? `${loaderData.author.display_name} on Influencers.com`
        : "Post not found — Influencers.com",
      loaderData?.caption || "Creator × Brand showcase post on Influencers.com.",
    );
    if (!ogImage) return meta;
    return {
      ...meta,
      meta: [
        ...meta.meta,
        { property: "og:image", content: ogImage },
        { name: "twitter:image", content: ogImage },
      ],
    };
  },
  component: ScrollFeedPostViewerPage,
  notFoundComponent: () => (
    <Layout>
      <div className="page-shell grid min-h-[60vh] place-items-center text-center">
        <div>
          <h1 className="font-display text-4xl font-bold">Post not found</h1>
          <Button className="mt-6" asChild>
            <Link to="/feed">Back to Explore Feed</Link>
          </Button>
        </div>
      </div>
    </Layout>
  ),
});

function ScrollViewerSlide({
  post,
  isActive,
  onScrolledIntoView,
}: {
  post: PublicSocialPost;
  isActive: boolean;
  onScrolledIntoView: (postId: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [saved, setSaved] = useState(() => post.is_saved || isSessionPostSaved(post.id));
  const [savesCount, setSavesCount] = useState(post.saves_count);
  const [viewsCount, setViewsCount] = useState(post.views_count);
  const [sharesCount, setSharesCount] = useState(post.shares_count);
  const viewTrackedRef = useRef(false);

  const slides = post.media_items || [];
  const activeSlide = slides[slideIdx] || slides[0];

  // Snap-scroll active post detection + auto-play/pause video + view counter
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            onScrolledIntoView(post.id);
            if (!viewTrackedRef.current) {
              viewTrackedRef.current = true;
              void trackPublicPostMetric(post.id, "view").then((res) => {
                if (res) setViewsCount(res.views_count);
                else setViewsCount((v) => v + 1);
              });
            }
          }
        }
      },
      { threshold: [0.6] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [post.id, onScrolledIntoView]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isActive) {
      void vid.play().catch(() => {
        // Autoplay muted handled cleanly by browser policy
      });
    } else if (!vid.paused) {
      vid.pause();
    }
  }, [isActive, slideIdx]);

  const handleToggleSave = () => {
    const nowSaved = toggleSessionPostSave(post);
    setSaved(nowSaved);
    setSavesCount((c) => Math.max(0, c + (nowSaved ? 1 : -1)));
    toast.success(nowSaved ? "Post saved to your session bookmarks" : "Removed from saved posts");
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/post/${post.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${post.author.display_name} on Influencers.com`,
          text: post.caption || "Check out this Creator showcase",
          url: shareUrl,
        });
      } else {
        await navigator.clipboard?.writeText(shareUrl);
        toast.success("Post link copied! Opening this link plays this exact post.");
      }
    } catch {
      await navigator.clipboard?.writeText(shareUrl);
      toast.success("Post link copied to clipboard!");
    }
    const updated = await trackPublicPostMetric(post.id, "share");
    if (updated) setSharesCount(updated.shares_count);
    else setSharesCount((s) => s + 1);
  };

  return (
    <div
      ref={containerRef}
      id={`feed-post-${post.id}`}
      className="grid min-h-[78vh] snap-start grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card shadow-lg lg:grid-cols-[1.25fr_0.95fr]"
    >
      {/* Left: Media / Reel Player */}
      <div className="relative flex min-h-[440px] items-center justify-center bg-black lg:min-h-[78vh]">
        {activeSlide ? (
          activeSlide.media_type === "VIDEO" ? (
            <video
              ref={videoRef}
              key={activeSlide.id}
              src={
                activeSlide.thumbnail_url
                  ? activeSlide.media_url
                  : `${activeSlide.media_url}#t=0.5`
              }
              poster={activeSlide.thumbnail_url || undefined}
              controls
              playsInline
              muted
              loop
              preload="metadata"
              className="max-h-[78vh] w-full object-contain"
            />
          ) : (
            <img
              src={activeSlide.media_url}
              alt={post.caption || "Showcase media"}
              className="max-h-[78vh] w-full object-contain"
            />
          )
        ) : (
          <div className="text-xs text-white/60">Media unavailable</div>
        )}

        <div className="pointer-events-none absolute left-3 top-3 flex gap-1.5">
          {post.accepted_collaborators?.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-[11px] font-bold text-white shadow">
              <Sparkles className="size-3" /> COLLAB
            </span>
          )}
          <span className="rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white">
            {post.post_type}
          </span>
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
              className="absolute left-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/85"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
              className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/85"
            >
              <ChevronRight className="size-4" />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {slides.map((s, idx) => (
                <span
                  key={s.id}
                  className={`size-2 rounded-full ${idx === slideIdx ? "bg-white" : "bg-white/40"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Right Side Panel: Details, External Platform Links, Share Counter & Bookmark */}
      <aside className="flex flex-col justify-between border-t border-border p-5 lg:border-l lg:border-t-0 lg:p-6">
        <div className="space-y-5">
          {/* Author x Collaborator Header */}
          <div className="flex items-start gap-3 border-b border-border/70 pb-4">
            <div className="flex shrink-0 -space-x-2">
              <Link to={actorRoute(post.author)}>
                <img
                  src={
                    post.author.avatar_url ||
                    `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(post.author.display_name)}`
                  }
                  alt={post.author.display_name}
                  className="size-11 rounded-full border-2 border-background object-cover"
                />
              </Link>
              {post.accepted_collaborators.slice(0, 2).map((collab) => (
                <Link key={collab.user_id} to={actorRoute(collab)}>
                  <img
                    src={
                      collab.avatar_url ||
                      `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(collab.display_name)}`
                    }
                    alt={collab.display_name}
                    className="size-11 rounded-full border-2 border-background object-cover"
                  />
                </Link>
              ))}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 text-sm font-extrabold">
                <Link to={actorRoute(post.author)} className="hover:text-brand">
                  {post.author.display_name}
                </Link>
                {post.author.verified && <BadgeCheck className="size-4 text-brand" />}
                {post.accepted_collaborators.length > 0 && (
                  <>
                    <span className="text-muted-foreground">×</span>
                    {post.accepted_collaborators.map((collab, i) => (
                      <span key={collab.user_id} className="inline-flex items-center gap-1">
                        {i > 0 && ", "}
                        <Link to={actorRoute(collab)} className="text-brand hover:underline">
                          {collab.display_name}
                        </Link>
                        {collab.verified && <BadgeCheck className="size-4 text-brand" />}
                      </span>
                    ))}
                  </>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span>@{post.author.handle || post.author.role.toLowerCase()}</span>
                {post.created_at && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3" /> {formatPublicTimestamp(post.created_at)}
                  </span>
                )}
                {post.location_name && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3" /> {post.location_name}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Caption + Clickable @Mentions */}
          <div className="space-y-2">
            <RenderCaptionWithMentions
              caption={post.caption}
              mentions={post.mentions || []}
              collaborators={post.accepted_collaborators || []}
            />
            {post.linked_campaign_title && (
              <p className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-1 text-xs font-semibold text-foreground">
                Verified Campaign: {post.linked_campaign_title}
              </p>
            )}
          </div>

          {/* Multiple External Platform Links (Side Panel!) */}
          <div className="space-y-2.5 rounded-xl border border-border/80 bg-secondary/35 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Original Platform & External Links
            </p>
            {post.external_links && post.external_links.length > 0 ? (
              <div className="grid gap-2">
                {post.external_links.map((lnk, idx) => (
                  <a
                    key={idx}
                    href={lnk.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3.5 py-2.5 text-xs font-semibold transition hover:border-brand hover:text-brand"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Link2 className="size-4 shrink-0 text-brand" />
                      <span className="truncate">
                        {lnk.platform}
                        {lnk.label ? ` — ${lnk.label}` : ""}
                      </span>
                    </span>
                    <ExternalLink className="size-3.5 shrink-0" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No external platform links attached to this showcase post.
              </p>
            )}

            {/* Quick profile links for Author & Collaborators */}
            {(() => {
              const creatorActor = [post.author, ...post.accepted_collaborators].find(
                (a) => a.role === "CREATOR",
              );
              const ctaTarget = creatorActor ?? post.author;
              return (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" asChild>
                    <Link to={actorRoute(ctaTarget)}>
                      {ctaTarget.role === "CREATOR"
                        ? "Collaborate / Hire"
                        : `View ${ctaTarget.display_name}`}
                    </Link>
                  </Button>
                  {ctaTarget.user_id !== post.author.user_id && (
                    <Button size="sm" variant="outline" asChild>
                      <Link to={actorRoute(post.author)}>View {post.author.display_name}</Link>
                    </Button>
                  )}
                  {post.accepted_collaborators
                    .filter((c) => c.user_id !== ctaTarget.user_id)
                    .map((c) => (
                      <Button key={c.user_id} size="sm" variant="outline" asChild>
                        <Link to={actorRoute(c)}>View {c.display_name}</Link>
                      </Button>
                    ))}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Bottom Stats, Share Counter & Bookmark */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-medium text-foreground">
              <Eye className="size-4 text-brand" /> {viewsCount} views
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-foreground">
              <Share2 className="size-4 text-brand" /> {sharesCount} shares
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void handleShare()}>
              <Share2 className="size-4" /> Share ({sharesCount})
            </Button>
            <Button
              variant={saved ? "default" : "outline"}
              size="sm"
              onClick={handleToggleSave}
            >
              <Bookmark className={`size-4 ${saved ? "fill-current" : ""}`} />
              {saved ? "Saved" : "Save"} ({savesCount})
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}

function buildFeedQuery(
  search: { filter?: string | undefined; sort?: string | undefined; q?: string | undefined },
  page: number,
) {
  return {
    ...(search.filter === "REEL" ? { type: "REEL" } : {}),
    ...(search.filter === "IMAGE" ? { type: "IMAGE" } : {}),
    ...(search.filter === "COLLAB" ? { collab_only: true } : {}),
    ...(search.q ? { q: search.q } : {}),
    ...(search.sort === "trending" ? { sort: "trending" as const } : {}),
    page,
  };
}

function ScrollFeedPostViewerPage() {
  const initialPost = Route.useLoaderData();
  const search = Route.useSearch();
  const [feedQueue, setFeedQueue] = useState<PublicSocialPost[]>([initialPost]);
  const [activePostId, setActivePostId] = useState<string>(initialPost.id);
  const [hasNext, setHasNext] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const scrollRootRef = useRef<HTMLDivElement>(null);
  const nextPageRef = useRef(2);
  const loadingMoreRef = useRef(false);

  // Reset queue if route param postId changes from external link navigation
  useEffect(() => {
    setFeedQueue([initialPost]);
    setActivePostId(initialPost.id);
    setHasNext(false);
    setLoadingMore(false);
    nextPageRef.current = 2;
    loadingMoreRef.current = false;
    if (scrollRootRef.current) scrollRootRef.current.scrollTo({ top: 0 });
  }, [initialPost]);

  // Preload surrounding feed posts matching selected Explore filter for smooth vertical scroll
  useEffect(() => {
    let active = true;
    const loadQueue = async () => {
      if (search.filter === "SAVED") {
        const saved = getSessionSavedPosts();
        const rest = saved.filter((p) => p.id !== initialPost.id);
        if (active) {
          setFeedQueue([initialPost, ...rest]);
          setHasNext(false);
        }
        return;
      }
      try {
        const res = await getPublicFeed(buildFeedQuery(search, 1));
        if (!active) return;
        const others = (res.results || []).filter((p) => p.id !== initialPost.id);
        setFeedQueue([initialPost, ...others]);
        setHasNext(Boolean(res.next));
        nextPageRef.current = 2;
      } catch {
        // Single post remains cleanly viewable even if list fails
      }
    };
    void loadQueue();
    return () => {
      active = false;
    };
  }, [initialPost, search.filter, search.sort, search.q]);

  const loadNextPage = useCallback(async () => {
    if (search.filter === "SAVED" || !hasNext || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const res = await getPublicFeed(buildFeedQuery(search, nextPageRef.current));
      nextPageRef.current += 1;
      setHasNext(Boolean(res.next));
      const incoming = res.results || [];
      if (incoming.length > 0) {
        setFeedQueue((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          const unique = incoming.filter((p) => !seen.has(p.id));
          return unique.length > 0 ? [...prev, ...unique] : prev;
        });
      }
    } catch {
      // Keep already-loaded queue intact on transient network error
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [hasNext, search]);

  const handleScrolledIntoView = useCallback((postId: string) => {
    setActivePostId(postId);
    if (typeof window !== "undefined") {
      const targetPath = `/post/${postId}${window.location.search}`;
      if (window.location.pathname !== `/post/${postId}`) {
        window.history.replaceState(null, "", targetPath);
      }
    }
  }, []);

  const currentIdx = Math.max(
    0,
    feedQueue.findIndex((p) => p.id === activePostId),
  );

  useEffect(() => {
    if (hasNext && currentIdx >= Math.max(0, feedQueue.length - 3)) {
      void loadNextPage();
    }
  }, [currentIdx, feedQueue.length, hasNext, loadNextPage]);

  const scrollToOffset = useCallback(
    (delta: number) => {
      const next = feedQueue[currentIdx + delta];
      if (!next) return;
      const el = document.getElementById(`feed-post-${next.id}`);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [feedQueue, currentIdx],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        scrollToOffset(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        scrollToOffset(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scrollToOffset]);

  return (
    <Layout>
      <section className="page-shell py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" asChild>
            <Link to="/feed">
              <ArrowLeft className="size-4" /> Back to Explore Feed
            </Link>
          </Button>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>
              Post {currentIdx + 1} of {feedQueue.length} · Scroll down for next
            </span>
            <Button
              size="icon"
              variant="outline"
              className="size-8"
              disabled={currentIdx <= 0}
              onClick={() => scrollToOffset(-1)}
              aria-label="Previous post"
            >
              <ArrowUp className="size-4" />
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="size-8"
              disabled={currentIdx >= feedQueue.length - 1}
              onClick={() => scrollToOffset(1)}
              aria-label="Next post"
            >
              <ArrowDown className="size-4" />
            </Button>
          </div>
        </div>

        {/* Snap-Scroll Vertical Reels & Showcase Viewer */}
        <div
          ref={scrollRootRef}
          className="h-[80vh] snap-y snap-mandatory space-y-6 overflow-y-auto pr-1 scroll-smooth"
        >
          {feedQueue.map((post) => (
            <ScrollViewerSlide
              key={post.id}
              post={post}
              isActive={post.id === activePostId}
              onScrolledIntoView={handleScrolledIntoView}
            />
          ))}
          {loadingMore && (
            <p className="py-4 text-center text-xs text-muted-foreground">
              Loading more showcase posts...
            </p>
          )}
        </div>
      </section>
    </Layout>
  );
}
