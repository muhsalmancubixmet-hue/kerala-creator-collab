import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BadgeCheck,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Info,
  MapPin,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RenderCaptionWithMentions, actorRoute } from "@/components/feed-post-card";
import { Navbar, pageMeta } from "@/components/marketplace";
import { SocialPlatformLinks } from "@/components/social-icons";
import { useMarketplaceAuth } from "@/lib/auth";
import {
  formatPublicTimestamp,
  getPublicFeed,
  getPublicPostDetail,
  trackPublicPostMetric,
  type PublicSocialPost,
} from "@/services/social-feed-api";

type FeedFilter = "ALL" | "REEL" | "IMAGE" | "COLLAB" | "SAVED";
type FeedSort = "recent" | "trending";

type ViewerSearch = {
  filter?: string;
  sort?: string;
  q?: string;
};

type BackFeedSearch = {
  filter?: FeedFilter;
  sort?: FeedSort;
  q?: string;
};

const VALID_FILTERS = new Set<FeedFilter>(["ALL", "REEL", "IMAGE", "COLLAB", "SAVED"]);

function toBackFeedSearch(search: ViewerSearch): BackFeedSearch {
  const out: BackFeedSearch = {};
  if (search.filter && VALID_FILTERS.has(search.filter as FeedFilter)) {
    out.filter = search.filter as FeedFilter;
  }
  if (search.sort === "recent" || search.sort === "trending") {
    out.sort = search.sort;
  }
  if (search.q) {
    out.q = search.q;
  }
  return out;
}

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
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="page-shell grid min-h-[70vh] place-items-center text-center">
        <div>
          <h1 className="font-display text-4xl font-bold">Post not found</h1>
          <Button className="mt-6" asChild>
            <Link to="/feed">Back to Explore Feed</Link>
          </Button>
        </div>
      </div>
    </div>
  ),
});

function ScrollViewerSlide({
  post,
  isActive,
  index,
  total,
  scrollRoot,
  backFeedSearch,
  onScrolledIntoView,
}: {
  post: PublicSocialPost;
  isActive: boolean;
  index: number;
  total: number;
  scrollRoot: HTMLElement | null;
  backFeedSearch: BackFeedSearch;
  onScrolledIntoView: (postId: string) => void;
}) {
  const navigate = useNavigate();
  const { savedPosts, savedPostIds, toggleSavePost, requireAuth } = useMarketplaceAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const desktopVideoRef = useRef<HTMLVideoElement>(null);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [mediaFailed, setMediaFailed] = useState(false);
  const saved = savedPostIds.has(post.id);
  const matchedSaved = savedPosts.find((p) => p.id === post.id);
  const [savesCount, setSavesCount] = useState(post.saves_count);
  const displaySavesCount = matchedSaved ? matchedSaved.saves_count : savesCount;
  const [viewsCount, setViewsCount] = useState(post.views_count);
  const [sharesCount, setSharesCount] = useState(post.shares_count);
  const viewTrackedRef = useRef(false);

  const slides = post.media_items || [];
  const activeSlide = slides[slideIdx] || slides[0];

  useEffect(() => {
    setMediaFailed(false);
  }, [activeSlide?.id]);
  const creatorActor = [post.author, ...post.accepted_collaborators].find(
    (a) => a.role === "CREATOR",
  );
  const ctaTarget = creatorActor ?? post.author;
  const isLongCaption = (post.caption || "").length > 90 || (post.caption || "").includes("\n");

  // Snap-scroll active post detection bound directly to the scroll container
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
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
      { root: scrollRoot, threshold: [0.55] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [post.id, scrollRoot, onScrolledIntoView]);

  // Synchronize playback across desktop and mobile video elements without audio overlap
  useEffect(() => {
    const syncVideo = (vid: HTMLVideoElement | null, visible: boolean) => {
      if (!vid) return;
      vid.muted = muted;
      if (isActive && visible) {
        void vid.play().catch(() => {
          // Browsers enforce autoplay muted policy cleanly
        });
      } else if (!vid.paused) {
        vid.pause();
      }
    };
    const isDesktop = typeof window !== "undefined" && window.innerWidth >= 1024;
    syncVideo(desktopVideoRef.current, isDesktop);
    syncVideo(mobileVideoRef.current, !isDesktop);
  }, [isActive, slideIdx, muted]);

  const handleToggleSave = async () => {
    const res = await toggleSavePost(post);
    if (res) {
      setSavesCount(res.saves_count);
    }
  };

  const handleConnectClick = () => {
    setDetailsOpen(false);
    requireAuth("Sign in to connect or hire creators.", () => {
      void navigate({ to: actorRoute(ctaTarget) });
    });
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/post/${post.id}`;
    let shared = false;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${post.author.display_name} on Influencers.com`,
          text: post.caption || "Check out this Creator showcase",
          url: shareUrl,
        });
        shared = true;
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
    }
    if (!shared) {
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(shareUrl);
          toast.success("Post link copied to clipboard!");
          shared = true;
        } else {
          toast.error("Could not copy post link");
          return;
        }
      } catch {
        toast.error("Could not copy post link");
        return;
      }
    }
    const updated = await trackPublicPostMetric(post.id, "share");
    if (updated) setSharesCount(updated.shares_count);
    else setSharesCount((s) => s + 1);
  };

  const toggleVideoPlayPause = (vid: HTMLVideoElement | null) => {
    if (!vid) return;
    if (vid.paused) void vid.play().catch(() => {});
    else vid.pause();
  };

  return (
    <div
      ref={containerRef}
      id={`feed-post-${post.id}`}
      className="h-full w-full shrink-0 snap-start snap-always lg:py-3"
    >
      {/* ==================== MOBILE / TABLET FULLSCREEN REELS VIEW (< lg) ==================== */}
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-black lg:hidden">
        {activeSlide ? (
          activeSlide.media_type === "VIDEO" ? (
            <video
              ref={mobileVideoRef}
              key={`mob-${activeSlide.id}`}
              src={
                activeSlide.thumbnail_url ? activeSlide.media_url : `${activeSlide.media_url}#t=0.5`
              }
              poster={activeSlide.thumbnail_url || undefined}
              playsInline
              muted={muted}
              loop
              preload="metadata"
              onClick={() => toggleVideoPlayPause(mobileVideoRef.current)}
              className="h-full w-full object-contain"
            />
          ) : !mediaFailed ? (
            <img
              src={activeSlide.media_url}
              alt={post.caption || "Showcase media"}
              loading="lazy"
              onError={() => setMediaFailed(true)}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="text-xs text-white/60">Media unavailable</div>
          )
        ) : (
          <div className="text-xs text-white/60">Media unavailable</div>
        )}

        {/* Readability gradients */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/65 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

        {/* Mobile Top Overlay Bar */}
        <div className="absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2">
          <Link
            to="/feed"
            search={backFeedSearch}
            aria-label="Back to Explore Feed"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md"
          >
            <ArrowLeft className="size-3.5" /> Explore
          </Link>

          <div className="flex items-center gap-1.5">
            {post.accepted_collaborators?.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-[10px] font-bold text-white shadow">
                <Sparkles className="size-2.5" /> COLLAB
              </span>
            )}
            <span className="rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-md">
              {index + 1} / {total}
            </span>
            {activeSlide?.media_type === "VIDEO" && (
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? "Unmute video" : "Mute video"}
                className="grid size-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur-md"
              >
                {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Carousel controls when multiple slides */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
              className="absolute left-2 top-1/2 z-20 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
              className="absolute right-14 top-1/2 z-20 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white"
            >
              <ChevronRight className="size-4" />
            </button>
          </>
        )}

        {/* Mobile Right Vertical Action Rail (Views, Share, Save, Genuine Social Icons, Info) */}
        <div className="absolute bottom-5 right-2.5 z-20 flex max-h-[calc(100%-5.5rem)] flex-col items-center gap-2.5 overflow-y-auto pb-[env(safe-area-inset-bottom)] text-white no-scrollbar sm:gap-3">
          <div className="flex flex-col items-center gap-0.5 text-[11px] font-semibold drop-shadow">
            <span className="grid size-10 place-items-center rounded-full bg-black/45 backdrop-blur-md">
              <Eye className="size-5" />
            </span>
            <span>{viewsCount}</span>
          </div>

          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="Share post"
            className="flex flex-col items-center gap-0.5 text-[11px] font-semibold drop-shadow"
          >
            <span className="grid size-10 place-items-center rounded-full bg-black/45 backdrop-blur-md transition active:scale-95">
              <Share2 className="size-5" />
            </span>
            <span>{sharesCount}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleToggleSave()}
            aria-label={saved ? "Unsave post" : "Save post"}
            className="flex flex-col items-center gap-0.5 text-[11px] font-semibold drop-shadow"
          >
            <span className="grid size-10 place-items-center rounded-full bg-black/45 backdrop-blur-md transition active:scale-95">
              <Bookmark className={`size-5 ${saved ? "fill-brand text-brand" : ""}`} />
            </span>
            <span>{displaySavesCount}</span>
          </button>

          {post.external_links && post.external_links.length > 0 && (
            <SocialPlatformLinks links={post.external_links} variant="mobile-rail" />
          )}

          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            aria-label="See full post details"
            className="grid size-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur-md"
          >
            <Info className="size-5" />
          </button>
        </div>

        {/* Mobile Bottom-Left Creator Attribution + Clamped Description + Collaborate CTA */}
        <div className="absolute bottom-5 left-3 right-16 z-20 space-y-2.5 pb-[env(safe-area-inset-bottom)] text-white">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to={actorRoute(post.author)} className="flex min-w-0 items-center gap-2">
              <img
                src={
                  post.author.avatar_url ||
                  `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(post.author.display_name)}`
                }
                alt={post.author.display_name}
                loading="lazy"
                onError={(e) => {
                  const fallback = `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(post.author.display_name)}`;
                  if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                }}
                className="size-9 shrink-0 rounded-full border border-white/70 object-cover"
              />
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate text-sm font-bold leading-tight">
                  <span className="truncate">{post.author.display_name}</span>
                  {post.author.verified && <BadgeCheck className="size-3.5 shrink-0 text-brand" />}
                </p>
                {post.accepted_collaborators.length > 0 && (
                  <p className="truncate text-[11px] text-white/85">
                    × {post.accepted_collaborators.map((c) => c.display_name).join(", ")}
                  </p>
                )}
              </div>
            </Link>

            <button
              type="button"
              onClick={handleConnectClick}
              className="inline-flex min-h-9 items-center rounded-md border border-white/40 bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md hover:border-brand hover:bg-brand"
            >
              {ctaTarget.role === "CREATOR" ? "Collaborate" : "View Brand"}
            </button>
          </div>

          {post.caption && (
            <div className="text-xs leading-relaxed text-white/95">
              <p className="line-clamp-2 break-words">{post.caption}</p>
              <button
                type="button"
                onClick={() => setDetailsOpen(true)}
                className="mt-0.5 font-bold text-white/80 underline-offset-2 hover:text-white hover:underline"
              >
                {isLongCaption ? "See more" : "View details"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ==================== DESKTOP CINEMA SPLIT VIEW (>= lg) ==================== */}
      <div className="page-shell hidden h-full lg:grid lg:grid-cols-[1.25fr_0.95fr] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-border lg:bg-card lg:shadow-lg">
        {/* Left: Media / Reel Player */}
        <div className="relative flex h-full min-h-0 items-center justify-center bg-black">
          {activeSlide ? (
            activeSlide.media_type === "VIDEO" ? (
              <video
                ref={desktopVideoRef}
                key={`desk-${activeSlide.id}`}
                src={
                  activeSlide.thumbnail_url
                    ? activeSlide.media_url
                    : `${activeSlide.media_url}#t=0.5`
                }
                poster={activeSlide.thumbnail_url || undefined}
                controls
                playsInline
                muted={muted}
                loop
                preload="metadata"
                className="h-full max-h-full w-full object-contain"
              />
            ) : !mediaFailed ? (
              <img
                src={activeSlide.media_url}
                alt={post.caption || "Showcase media"}
                loading="lazy"
                onError={() => setMediaFailed(true)}
                className="h-full max-h-full w-full object-contain"
              />
            ) : (
              <div className="text-xs text-white/60">Media unavailable</div>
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
              {activeSlide?.media_type === "VIDEO" && post.post_type === "IMAGE"
                ? "REEL"
                : post.post_type}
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
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Go to slide ${idx + 1} of ${slides.length}`}
                    aria-current={idx === slideIdx || undefined}
                    onClick={() => setSlideIdx(idx)}
                    className={`size-2 rounded-full transition ${
                      idx === slideIdx ? "bg-white scale-110" : "bg-white/40 hover:bg-white/75"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Right Side Panel: Details, Clamped Description + Popup Trigger, Social Brand Icons, Actions */}
        <aside className="flex h-full min-h-0 flex-col justify-between border-l border-border p-6">
          <div className="min-h-0 space-y-5 overflow-y-auto pr-1 no-scrollbar">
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
                  <span>
                    @{post.author.handle || post.author.role.toLowerCase()}
                    {post.accepted_collaborators.map((c) => (c.handle ? ` × @${c.handle}` : ""))}
                  </span>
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

            {/* Compact Caption Preview + See More Popup Button */}
            <div className="space-y-2">
              {post.caption && (
                <div>
                  <div className="line-clamp-3 overflow-hidden">
                    <RenderCaptionWithMentions
                      caption={post.caption}
                      mentions={post.mentions || []}
                      collaborators={post.accepted_collaborators || []}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailsOpen(true)}
                    className="mt-1.5 text-xs font-bold text-brand hover:underline"
                  >
                    {isLongCaption ? "See more" : "View full details"}
                  </button>
                </div>
              )}
              {post.linked_campaign_title && (
                <p className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-1 text-xs font-semibold text-foreground">
                  Verified Campaign: {post.linked_campaign_title}
                </p>
              )}
            </div>

            {/* Branded Social Media Icons Row */}
            <div className="space-y-2.5 rounded-xl border border-border/80 bg-secondary/35 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Watch / Follow on Original Platforms
              </p>
              {post.external_links && post.external_links.length > 0 ? (
                <SocialPlatformLinks links={post.external_links} variant="desktop" />
              ) : (
                <p className="text-xs text-muted-foreground">
                  No external social platform links attached.
                </p>
              )}

              {/* Quick Collaborate & Profile CTAs */}
              <div className="flex flex-wrap gap-2 pt-2">
                <Button size="sm" onClick={handleConnectClick}>
                  {ctaTarget.role === "CREATOR"
                    ? "Collaborate / Hire"
                    : `View ${ctaTarget.display_name}`}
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
            </div>
          </div>

          {/* Bottom Stats, Share Counter & DB-Backed Bookmark */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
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
                onClick={() => void handleToggleSave()}
              >
                <Bookmark className={`size-4 ${saved ? "fill-current" : ""}`} />
                {saved ? "Saved" : "Save"} ({displaySavesCount})
              </Button>
            </div>
          </div>
        </aside>
      </div>

      {/* ==================== FULL DESCRIPTION & LINKS POPUP DIALOG ==================== */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2 pr-6 font-display text-lg">
              <span>{post.author.display_name}</span>
              {post.author.verified && <BadgeCheck className="size-4 text-brand" />}
              {post.accepted_collaborators.length > 0 && (
                <span className="text-sm font-semibold text-brand">
                  × {post.accepted_collaborators.map((c) => c.display_name).join(", ")}
                </span>
              )}
            </DialogTitle>
            <DialogDescription>
              @{post.author.handle || post.author.role.toLowerCase()}
              {post.created_at ? ` · ${formatPublicTimestamp(post.created_at)}` : ""}
              {post.location_name ? ` · ${post.location_name}` : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {post.caption && (
              <div className="rounded-lg border border-border bg-secondary/25 p-3.5">
                <RenderCaptionWithMentions
                  caption={post.caption}
                  mentions={post.mentions || []}
                  collaborators={post.accepted_collaborators || []}
                />
              </div>
            )}

            {post.hashtags && post.hashtags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {post.hashtags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-brand"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {post.linked_campaign_title && (
              <p className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-1.5 text-xs font-semibold">
                Verified Campaign: {post.linked_campaign_title}
              </p>
            )}

            {post.external_links && post.external_links.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Platform Links
                </p>
                <SocialPlatformLinks links={post.external_links} variant="desktop" />
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-3">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>{viewsCount} views</span>
                <span>{sharesCount} shares</span>
                <span>{displaySavesCount} saves</span>
              </div>
              <Button size="sm" onClick={handleConnectClick}>
                {ctaTarget.role === "CREATOR"
                  ? "Collaborate / Hire"
                  : `View ${ctaTarget.display_name}`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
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
  const { savedPosts, isAuthenticated } = useMarketplaceAuth();
  const savedPostsRef = useRef(savedPosts);
  savedPostsRef.current = savedPosts;
  const search = Route.useSearch();
  const filterVal = search.filter;
  const sortVal = search.sort;
  const queryVal = search.q;
  const backFeedSearch = toBackFeedSearch(search);

  const [feedQueue, setFeedQueue] = useState<PublicSocialPost[]>([initialPost]);
  const [activePostId, setActivePostId] = useState<string>(initialPost.id);
  const [hasNext, setHasNext] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [scrollRootEl, setScrollRootEl] = useState<HTMLElement | null>(null);
  const activePostIdRef = useRef<string>(initialPost.id);
  const loadedInitialIdRef = useRef<string>(initialPost.id);
  const nextPageRef = useRef(2);
  const loadingMoreRef = useRef(false);
  const wheelLockUntilRef = useRef(0);

  // Reset queue only on genuine navigation to a different root postId
  useEffect(() => {
    if (loadedInitialIdRef.current === initialPost.id) return;
    loadedInitialIdRef.current = initialPost.id;
    activePostIdRef.current = initialPost.id;
    setFeedQueue([initialPost]);
    setActivePostId(initialPost.id);
    setHasNext(false);
    setLoadingMore(false);
    setLoadMoreError(false);
    nextPageRef.current = 2;
    loadingMoreRef.current = false;
    scrollRootEl?.scrollTo({ top: 0 });
  }, [initialPost, scrollRootEl]);

  // Preload first page of matching feed posts cleanly using primitive query deps
  useEffect(() => {
    let active = true;
    const loadQueue = async () => {
      if (filterVal === "SAVED") {
        const rest = savedPostsRef.current.filter((p) => p.id !== initialPost.id);
        if (active) {
          setFeedQueue([initialPost, ...rest]);
          setHasNext(false);
        }
        return;
      }
      try {
        const res = await getPublicFeed(
          buildFeedQuery({ filter: filterVal, sort: sortVal, q: queryVal }, 1),
        );
        if (!active) return;
        const others = (res.results || []).filter((p) => p.id !== initialPost.id);
        setFeedQueue([initialPost, ...others]);
        setHasNext(Boolean(res.next));
        nextPageRef.current = 2;
      } catch {
        // Initial post remains cleanly viewable even if feed fetch fails
      }
    };
    void loadQueue();
    return () => {
      active = false;
    };
  }, [initialPost, filterVal, sortVal, queryVal, isAuthenticated]);

  const loadNextPage = useCallback(async () => {
    if (filterVal === "SAVED" || !hasNext || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setLoadMoreError(false);
    try {
      const res = await getPublicFeed(
        buildFeedQuery({ filter: filterVal, sort: sortVal, q: queryVal }, nextPageRef.current),
      );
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
      setLoadMoreError(true);
      toast.error("Couldn't load more posts.");
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [hasNext, filterVal, sortVal, queryVal]);

  const handleScrolledIntoView = useCallback((postId: string) => {
    activePostIdRef.current = postId;
    setActivePostId(postId);
    if (typeof window !== "undefined") {
      const targetPath = `/post/${postId}${window.location.search}`;
      if (window.location.pathname !== `/post/${postId}`) {
        // Bypass TanStack History's patched replaceState to keep URL synced without resetting Route.loader
        History.prototype.replaceState.call(window.history, window.history.state, "", targetPath);
      }
    }
  }, []);

  const currentIdx = Math.max(
    0,
    feedQueue.findIndex((p) => p.id === activePostId),
  );

  // Preload subsequent feed pages when approaching queue tail
  useEffect(() => {
    if (hasNext && !loadMoreError && currentIdx >= Math.max(0, feedQueue.length - 3)) {
      void loadNextPage();
    }
  }, [currentIdx, feedQueue.length, hasNext, loadMoreError, loadNextPage]);

  const scrollToIndex = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(feedQueue.length - 1, targetIdx));
      const targetPost = feedQueue[clamped];
      if (!targetPost || !scrollRootEl) return;
      const el = document.getElementById(`feed-post-${targetPost.id}`);
      if (el) {
        scrollRootEl.scrollTo({ top: el.offsetTop, behavior: "smooth" });
      }
    },
    [feedQueue, scrollRootEl],
  );

  const scrollToOffset = useCallback(
    (delta: number) => {
      const liveIdx = Math.max(
        0,
        feedQueue.findIndex((p) => p.id === activePostIdRef.current),
      );
      scrollToIndex(liveIdx + delta);
    },
    [feedQueue, scrollToIndex],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) {
        return;
      }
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

  // Discrete 1-reel-per-gesture wheel controller on desktop so gentle wheel ticks never snap back
  useEffect(() => {
    const root = scrollRootEl;
    if (!root) return;

    const onWheel = (e: WheelEvent) => {
      if (window.innerWidth < 1024) return;
      // Preserve inner scrolling inside long right-side metadata columns or open modals
      const target = e.target as HTMLElement | null;
      const scrollableAside = target?.closest("aside .overflow-y-auto") as HTMLElement | null;
      if (scrollableAside && scrollableAside.scrollHeight > scrollableAside.clientHeight + 4) {
        const atTop = scrollableAside.scrollTop <= 0 && e.deltaY < 0;
        const atBottom =
          scrollableAside.scrollTop + scrollableAside.clientHeight >=
            scrollableAside.scrollHeight - 2 && e.deltaY > 0;
        if (!atTop && !atBottom) return;
      }

      if (Math.abs(e.deltaY) < 12) return;
      e.preventDefault();

      const now = Date.now();
      if (now < wheelLockUntilRef.current) return;
      wheelLockUntilRef.current = now + 420;
      scrollToOffset(e.deltaY > 0 ? 1 : -1);
    };

    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, [scrollRootEl, scrollToOffset]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <Navbar />

      {/* Desktop Sub-Header Controls (hidden on mobile fullscreen Reels mode) */}
      <div className="page-shell hidden shrink-0 items-center justify-between gap-3 py-2.5 lg:flex">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/feed" search={backFeedSearch}>
            <ArrowLeft className="size-4" /> Back to Explore Feed
          </Link>
        </Button>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>
            Post {currentIdx + 1} of {feedQueue.length} · Scroll or use ↑ ↓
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

      {/* Snap-Scroll Reels & Showcase Container (touch snap on mobile, discrete wheel on desktop) */}
      <main
        id="main-content"
        ref={setScrollRootEl}
        className="relative flex-1 min-h-0 snap-y snap-mandatory overflow-y-auto no-scrollbar lg:snap-none"
      >
        {feedQueue.map((post, idx) => (
          <ScrollViewerSlide
            key={post.id}
            post={post}
            index={idx}
            total={feedQueue.length}
            scrollRoot={scrollRootEl}
            backFeedSearch={backFeedSearch}
            isActive={post.id === activePostId}
            onScrolledIntoView={handleScrolledIntoView}
          />
        ))}
        {loadingMore && (
          <p className="py-4 text-center text-xs text-muted-foreground">
            Loading more showcase posts...
          </p>
        )}
        {!loadingMore && loadMoreError && hasNext && (
          <div className="flex flex-col items-center justify-center gap-2 py-6 text-center text-xs text-muted-foreground">
            <span>Could not load more posts.</span>
            <Button type="button" size="sm" variant="outline" onClick={() => void loadNextPage()}>
              Retry loading more
            </Button>
          </div>
        )}
        {!loadingMore && !hasNext && feedQueue.length > 0 && (
          <div className="flex flex-col items-center justify-center gap-2 py-6 text-center text-xs text-muted-foreground">
            <span>You&apos;ve reached the end of this showcase ({feedQueue.length} posts)</span>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => scrollToIndex(0)}>
                Back to Top
              </Button>
              <Button size="sm" asChild>
                <Link to="/feed" search={backFeedSearch}>
                  Explore Full Feed
                </Link>
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
