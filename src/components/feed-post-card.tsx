/**
 * Reusable Instagram-Style Showcase Post Card (kerala-creator-collab)
 * -------------------------------------------------------------------
 * Renders Images, Multi-Slide Carousels, and Videos/Reels (auto-pauses off-screen),
 * Co-Author Headers ("Creator x Business"), Clickable @mentions, Share & Save/Bookmark.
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
  MapPin,
  Share2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  isSessionPostSaved,
  toggleSessionPostSave,
  trackPublicPostMetric,
  type PublicActorCard,
  type PublicSocialPost,
} from "@/services/social-feed-api";

function actorRoute(actor: PublicActorCard): string {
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

export function FeedPostCard({
  post,
  onSaveChanged,
}: {
  post: PublicSocialPost;
  onSaveChanged?: (() => void) | undefined;
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [saved, setSaved] = useState(() => post.is_saved || isSessionPostSaved(post.id));
  const [savesCount, setSavesCount] = useState(post.saves_count);
  const [viewsCount, setViewsCount] = useState(post.views_count);
  const videoRef = useRef<HTMLVideoElement>(null);
  const viewTrackedRef = useRef(false);

  const slides = post.media_items || [];
  const activeSlide = slides[slideIdx] || slides[0];

  // Auto-pause video when scrolled out of viewport & track first view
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

  const handleToggleSave = () => {
    const nowSaved = toggleSessionPostSave(post);
    setSaved(nowSaved);
    setSavesCount((c) => Math.max(0, c + (nowSaved ? 1 : -1)));
    toast.success(nowSaved ? "Post saved to your session bookmarks" : "Removed from saved posts");
    onSaveChanged?.();
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      const shareUrl = `${window.location.origin}/post/${post.id}`;
      void navigator.clipboard?.writeText(shareUrl);
      toast.success("Post link copied to clipboard!");
      void trackPublicPostMetric(post.id, "share");
    }
  };

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition hover:shadow-md">
      {/* Co-Author Header ("Creator x Brand" for accepted collabs) */}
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
                    <span key={collab.user_id} className="inline-flex items-center gap-0.5">
                      {i > 0 && ", "}
                      <Link to={actorRoute(collab)} className="text-brand hover:underline">
                        {collab.display_name}
                      </Link>
                      {collab.verified && <BadgeCheck className="size-3.5 shrink-0 text-brand" />}
                    </span>
                  ))}
                </>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <span>@{post.author.handle || post.author.role.toLowerCase()}</span>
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
          title="Open full post"
          className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <ExternalLink className="size-3.5" />
        </Link>
      </header>

      {/* Media Viewport (Video/Reel, Photo, or Carousel) */}
      <div className="relative aspect-[4/5] w-full bg-ink">
        {activeSlide ? (
          activeSlide.media_type === "VIDEO" ? (
            <video
              ref={videoRef}
              key={activeSlide.id}
              src={activeSlide.media_url}
              poster={activeSlide.thumbnail_url || undefined}
              controls
              playsInline
              muted
              loop
              preload="metadata"
              className="h-full w-full object-cover"
            />
          ) : (
            <img
              src={activeSlide.media_url}
              alt={post.caption || "Showcase post"}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )
        ) : (
          <div className="grid h-full place-items-center text-xs text-white/60">Media unavailable</div>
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
            <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1">
              {slides.map((s, idx) => (
                <span
                  key={s.id}
                  className={`size-1.5 rounded-full ${idx === slideIdx ? "bg-white" : "bg-white/40"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Caption & Actions (Bookmark/Save + Share + Views — Zero Likes/Comments) */}
      <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
        <div className="space-y-1.5">
          <RenderCaptionWithMentions
            caption={post.caption}
            mentions={post.mentions || []}
            collaborators={post.accepted_collaborators || []}
          />
          {post.linked_campaign_title && (
            <p className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              Verified Campaign: {post.linked_campaign_title}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Eye className="size-3.5" /> {viewsCount} views
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1 font-medium text-foreground hover:text-brand"
            >
              <Share2 className="size-3.5" /> Share
            </button>
            <button
              type="button"
              onClick={handleToggleSave}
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
