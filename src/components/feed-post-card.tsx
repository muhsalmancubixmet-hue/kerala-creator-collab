/**
 * Reusable Instagram-Style Explore Tile & Showcase Post Card (kerala-creator-collab)
 * ----------------------------------------------------------------------------------
 * Exports:
 *   - ExploreGridTile: Compact Instagram Explore square/portrait visual tile opening /post/:id scroll viewer.
 *   - FeedPostCard: Rich profile card with Dual-Author Header, Carousels, Videos, External Links, Share & Save.
 * Intentionally excludes Comments & Likes per specification.
 */

import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Layers,
  MapPin,
  Play,
  Share2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useMarketplaceAuth } from "@/lib/auth";
import { SocialPlatformLinks } from "@/components/social-icons";
import {
  formatPublicTimestamp,
  trackPublicPostMetric,
  type PublicActorCard,
  type PublicSocialPost,
} from "@/services/social-feed-api";

export function actorRoute(actor: PublicActorCard): string {
  if (actor.role === "BUSINESS") {
    return `/business/${encodeURIComponent(actor.handle || actor.profile_id)}`;
  }
  return `/creator/${encodeURIComponent(actor.handle || actor.profile_id)}`;
}

export function RenderCaptionWithMentions({
  caption,
  mentions,
  collaborators,
}: {
  caption: string;
  mentions: PublicActorCard[];
  collaborators: PublicActorCard[];
}) {
  if (!caption) return null;
  const actorMap = new Map<string, PublicActorCard>();
  [...collaborators, ...mentions].forEach((a) => {
    if (a.handle) actorMap.set(a.handle.toLowerCase(), a);
  });

  const parts = caption.split(/(@[a-zA-Z0-9._-]{2,60})/g);
  return (
    <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap break-words">
      {parts.map((part, idx) => {
        if (part.startsWith("@")) {
          const handleKey = part.slice(1).toLowerCase();
          const matched = actorMap.get(handleKey);
          if (matched) {
            return (
              <Link
                key={idx}
                to={actorRoute(matched)}
                className="font-semibold text-brand hover:underline"
              >
                {part}
              </Link>
            );
          }
          return (
            <span key={idx} className="font-semibold text-brand">
              {part}
            </span>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </p>
  );
}

/**
 * Instagram Explore-style compact visual tile for `/feed`.
 * Clicking opens the vertical Scroll Reels/Posts viewer starting at that exact post.
 */
export function ExploreGridTile({
  post,
  feedSearchParams,
}: {
  post: PublicSocialPost;
  feedSearchParams?: { filter?: string; sort?: string; q?: string };
}) {
  const firstSlide = post.media_items?.[0];
  const isVideo = firstSlide?.media_type === "VIDEO";
  const isCarousel = (post.media_items?.length || 0) > 1;
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Link
      to="/post/$postId"
      params={{ postId: post.id }}
      {...(feedSearchParams ? { search: feedSearchParams } : {})}
      className="group relative block aspect-[4/5] overflow-hidden bg-ink shadow-sm sm:rounded-lg"
    >
      {firstSlide ? (
        isVideo ? (
          firstSlide.thumbnail_url && !imgFailed ? (
            <img
              src={firstSlide.thumbnail_url}
              alt={post.caption || "Reel thumbnail"}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <video
              src={`${firstSlide.media_url}#t=0.5`}
              muted
              playsInline
              preload="metadata"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          )
        ) : !imgFailed ? (
          <img
            src={firstSlide.media_url}
            alt={post.caption || "Explore showcase"}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-xs text-white/60">
            Preview unavailable
          </div>
        )
      ) : (
        <div className="grid h-full place-items-center text-xs text-white/60">No media</div>
      )}

      {/* Subtle gradient bottom for readability */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />

      {/* Top badges: Collab pill & Video/Carousel icon */}
      <div className="absolute inset-x-1.5 top-1.5 flex items-center justify-between gap-1 sm:inset-x-2.5 sm:top-2.5">
        <div>
          {post.accepted_collaborators?.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand/95 px-2 py-0.5 text-[10px] font-bold text-white shadow">
              <Sparkles className="size-2.5" /> COLLAB
            </span>
          )}
        </div>
        {(isVideo || isCarousel) && (
          <div className="grid size-7 place-items-center rounded-full bg-black/55 text-white backdrop-blur-xs">
            {isVideo ? <Play className="size-3.5 fill-current" /> : <Layers className="size-3.5" />}
          </div>
        )}
      </div>

      {/* Bottom Compact Attribution & Hover Stats */}
      <div className="absolute inset-x-0 bottom-0 p-1.5 text-white sm:p-2.5">
        <p
          className="truncate text-xs font-bold leading-tight drop-shadow"
          title={`@${post.author.handle || post.author.display_name}${post.accepted_collaborators?.length > 0 ? ` × @${post.accepted_collaborators[0]?.handle || post.accepted_collaborators[0]?.display_name}` : ""}`}
        >
          {post.author.display_name || `@${post.author.handle}`}
          {post.accepted_collaborators?.length > 0 && (
            <span className="text-white/90">
              {" "}
              ×{" "}
              {post.accepted_collaborators[0]?.display_name ||
                `@${post.accepted_collaborators[0]?.handle}`}
            </span>
          )}
        </p>
        <div className="mt-1 flex items-center gap-1.5 text-[10px] text-white/85 sm:gap-3 sm:text-[11px]">
          <span className="inline-flex items-center gap-1">
            <Eye className="size-3" /> {post.views_count}
          </span>
          <span className="inline-flex items-center gap-1">
            <Share2 className="size-3" /> {post.shares_count}
          </span>
          <span className="inline-flex items-center gap-1">
            <Bookmark className="size-3" /> {post.saves_count}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function FeedPostCard({
  post,
  onSaveChanged,
}: {
  post: PublicSocialPost;
  onSaveChanged?: (() => void) | undefined;
}) {
  const { isAuthenticated, savedPostIds, toggleSavePost } = useMarketplaceAuth();
  const [slideIdx, setSlideIdx] = useState(0);
  const [saved, setSaved] = useState(() => post.is_saved || savedPostIds.has(post.id));
  const [savesCount, setSavesCount] = useState(post.saves_count);
  const [viewsCount, setViewsCount] = useState(post.views_count);
  const [sharesCount, setSharesCount] = useState(post.shares_count);
  const [mediaFailed, setMediaFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const viewTrackedRef = useRef(false);

  useEffect(() => {
    setSaved(isAuthenticated ? savedPostIds.has(post.id) || post.is_saved : false);
  }, [isAuthenticated, savedPostIds, post.id, post.is_saved]);

  const slides = post.media_items || [];
  const activeSlide = slides[slideIdx] || slides[0];

  useEffect(() => {
    setMediaFailed(false);
  }, [activeSlide?.id]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!viewTrackedRef.current) {
              viewTrackedRef.current = true;
              setViewsCount((v) => v + 1);
              void trackPublicPostMetric(post.id, "view");
            }
          } else if (!el.paused) {
            el.pause();
          }
        }
      },
      { threshold: 0.45 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [post.id, slideIdx]);

  const handleToggleSave = async () => {
    const res = await toggleSavePost(post);
    if (!res) return;
    setSaved(res.is_saved);
    setSavesCount(res.saves_count);
    onSaveChanged?.();
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/post/${post.id}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Post link copied to clipboard!");
        const updated = await trackPublicPostMetric(post.id, "share");
        if (updated) setSharesCount(updated.shares_count);
        else setSharesCount((s) => s + 1);
      } else {
        toast.error("Could not copy post link");
      }
    } catch {
      toast.error("Could not copy post link");
    }
  };

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition hover:shadow-md">
      <header className="flex items-center justify-between gap-2 border-b border-border/60 px-3.5 py-2.5">
        <div className="min-w-0 flex items-center gap-2.5">
          <div className="flex shrink-0 -space-x-2">
            <Link to={actorRoute(post.author)}>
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
                className="size-8 rounded-full border-2 border-background object-cover"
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
                  loading="lazy"
                  onError={(e) => {
                    const fallback = `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(collab.display_name)}`;
                    if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                  }}
                  className="size-8 rounded-full border-2 border-background object-cover"
                />
              </Link>
            ))}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1 text-xs font-bold leading-tight">
              <Link to={actorRoute(post.author)} className="truncate hover:text-brand">
                {post.author.display_name}
              </Link>
              {post.author.verified && <BadgeCheck className="size-3.5 shrink-0 text-brand" />}
              {post.accepted_collaborators.length > 0 && (
                <>
                  <span className="text-muted-foreground">×</span>
                  {post.accepted_collaborators.map((collab, i) => (
                    <span key={collab.user_id} className="inline-flex max-w-full items-center gap-0.5">
                      {i > 0 && ", "}
                      <Link to={actorRoute(collab)} className="max-w-full truncate text-brand hover:underline">
                        {collab.display_name}
                      </Link>
                      {collab.verified && <BadgeCheck className="size-3.5 shrink-0 text-brand" />}
                    </span>
                  ))}
                </>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <span className="break-all">@{post.author.handle || post.author.role.toLowerCase()}</span>
              {post.created_at && <span>· {formatPublicTimestamp(post.created_at)}</span>}
              {post.location_name && (
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="size-3" /> {post.location_name}
                </span>
              )}
            </div>
          </div>
        </div>

        <Link
          to="/post/$postId"
          params={{ postId: post.id }}
          title="Open in scroll viewer"
          aria-label={`Open ${post.author.display_name || "creator"}'s post in scroll viewer`}
          className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <ExternalLink className="size-3.5" />
        </Link>
      </header>

      <div className="relative aspect-[4/5] w-full bg-ink">
        {activeSlide ? (
          activeSlide.media_type === "VIDEO" ? (
            <video
              ref={videoRef}
              key={activeSlide.id}
              src={
                activeSlide.thumbnail_url ? activeSlide.media_url : `${activeSlide.media_url}#t=0.5`
              }
              poster={activeSlide.thumbnail_url || undefined}
              controls
              playsInline
              muted
              loop
              preload="metadata"
              className="h-full w-full object-cover"
            />
          ) : !mediaFailed ? (
            <img
              src={activeSlide.media_url}
              alt={post.caption || "Showcase post"}
              loading="lazy"
              onError={() => setMediaFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="grid h-full place-items-center text-xs text-white/60">
              Media unavailable
            </div>
          )
        ) : (
          <div className="grid h-full place-items-center text-xs text-white/60">
            Media unavailable
          </div>
        )}

        <div className="pointer-events-none absolute left-2.5 top-2.5 flex gap-1.5">
          {post.accepted_collaborators.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
              <Sparkles className="size-2.5" /> COLLAB
            </span>
          )}
          <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">
            {post.post_type}
          </span>
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
              className="absolute left-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white hover:bg-black/80"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
              className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white hover:bg-black/80"
            >
              <ChevronRight className="size-4" />
            </button>
            <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Go to slide ${idx + 1} of ${slides.length}`}
                  aria-current={idx === slideIdx || undefined}
                  onClick={() => setSlideIdx(idx)}
                  className={`size-2 rounded-full transition ${
                    idx === slideIdx ? "bg-white scale-110" : "bg-white/45 hover:bg-white/75"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
        <div className="space-y-2">
          <RenderCaptionWithMentions
            caption={post.caption}
            mentions={post.mentions || []}
            collaborators={post.accepted_collaborators || []}
          />
          {post.external_links?.length > 0 && (
            <SocialPlatformLinks links={post.external_links} variant="desktop" />
          )}
          {post.linked_campaign_title && (
            <p className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              Verified Campaign: {post.linked_campaign_title}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Eye className="size-3.5" /> {viewsCount} views
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1 font-medium text-foreground hover:text-brand"
            >
              <Share2 className="size-3.5" /> Share ({sharesCount})
            </button>
            <button
              type="button"
              onClick={() => void handleToggleSave()}
              className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-brand"
            >
              <Bookmark className={`size-3.5 ${saved ? "fill-brand text-brand" : ""}`} />
              {saved ? "Saved" : "Save"} {savesCount > 0 ? `(${savesCount})` : ""}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
