import { useEffect, useId, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  BadgeCheck,
  Bookmark,
  ChevronRight,
  Copy,
  Download,
  Film,
  Heart,
  Instagram,
  MapPin,
  Play,
  Send,
  Share2,
  Star,
  Users,
  Youtube,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  CreatorCard,
  CreatorPortrait,
  Layout,
  SectionHeading,
  pageMeta,
  emptyDiscover,
} from "@/components/marketplace";
import { useMarketplaceAuth } from "@/lib/auth";
import { formatMoney, placeLabel } from "@/data/marketplace";
import type { Creator } from "@/types/marketplace";
import {
  getMarketplaceCreatorBySlug,
  getMarketplaceCreators,
  requestCreatorMediaKit,
} from "@/services/marketplace-api";
import { getPublicCreatorPosts, type PublicSocialPost } from "@/services/social-feed-api";
import { FeedPostCard } from "@/components/feed-post-card";
import { CollaborationDialog } from "@/components/collaboration-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/creator/$slug")({
  loader: async ({ params }) => {
    const creator = await getMarketplaceCreatorBySlug(params.slug);
    if (!creator) throw notFound();
    return creator;
  },
  head: ({ loaderData }) =>
    pageMeta(
      loaderData
        ? `${loaderData.name} — ${loaderData.category} Creator${loaderData.city ? ` in ${loaderData.city}` : ""}`
        : "Creator not found — Influencers.com",
      loaderData?.bio || "Explore creator profiles on Influencers.com.",
    ),
  component: Profile,
  notFoundComponent: () => (
    <Layout>
      <div className="page-shell grid min-h-[60vh] place-items-center text-center">
        <div>
          <h1 className="font-display text-4xl font-bold">Creator not found</h1>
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

function Profile() {
  const c = Route.useLoaderData();
  const { user, savedCreatorSlugs, toggleSaveCreator, requireAuth } = useMarketplaceAuth();
  const [collabOpen, setCollabOpen] = useState(false);
  const [mediaKitOpen, setMediaKitOpen] = useState(false);
  const [requesterName, setRequesterName] = useState("");
  const [requesterEmail, setRequesterEmail] = useState("");
  const [requestingKit, setRequestingKit] = useState(false);
  const [selectedService, setSelectedService] = useState<string | undefined>();
  const [selectedPrice, setSelectedPrice] = useState<number | null | undefined>();
  const [similar, setSimilar] = useState<Creator[]>([]);
  const [socialPosts, setSocialPosts] = useState<PublicSocialPost[]>([]);
  const [previewItem, setPreviewItem] = useState<NonNullable<Creator["portfolio"]>[number] | null>(
    null,
  );
  const [failedPortfolioIdx, setFailedPortfolioIdx] = useState<Set<number>>(() => new Set());
  const mediaKitId = useId();
  const cleanSlug = (c.handle || c.slug || "").replace(/^@/, "").toLowerCase();
  const saved = savedCreatorSlugs.has(cleanSlug);

  const handleToggleSave = () => {
    void toggleSaveCreator(c);
  };

  const handleOpenMediaKit = () => {
    requireAuth("Sign in to request this creator's media kit & rate card.", () => {
      if (user) {
        setRequesterName((prev) => prev || user.display_name || "");
        setRequesterEmail((prev) => prev || user.email || "");
      }
      setMediaKitOpen(true);
    });
  };

  const handleMediaKitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requesterName.trim() || !requesterEmail.trim()) {
      toast.error("Please enter your name and email address.");
      return;
    }
    setRequestingKit(true);
    try {
      const res = await requestCreatorMediaKit(c.slug, {
        requester_name: requesterName.trim(),
        requester_email: requesterEmail.trim(),
      });
      toast.success(res?.detail || `Media kit link dispatched to ${requesterEmail}!`);
      setMediaKitOpen(false);
      setRequesterName("");
      setRequesterEmail("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to dispatch media kit request.";
      toast.error(msg);
    } finally {
      setRequestingKit(false);
    }
  };

  useEffect(() => {
    let active = true;
    getMarketplaceCreators({ category: c.category })
      .then((res) => {
        if (active && res) {
          setSimilar(res.filter((x) => x.slug !== c.slug).slice(0, 3));
        }
      })
      .catch(() => {
        if (active) setSimilar([]);
      });
    getPublicCreatorPosts(c.slug)
      .then((res) => {
        if (active) setSocialPosts(res.results || []);
      })
      .catch(() => {
        if (active) setSocialPosts([]);
      });
    return () => {
      active = false;
    };
  }, [c.category, c.slug]);

  const copy = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard?.writeText(window.location.href);
      toast.success("Profile link copied");
    } catch {
      toast.error("Could not copy profile link");
    }
  };

  const shareProfile = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${c.name} — Influencers.com`,
          text: c.bio || `Check out ${c.name}'s creator profile on Influencers.com`,
          url: shareUrl,
        });
        toast.success("Profile shared");
        return;
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
    }
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Profile link copied to clipboard");
      } else {
        toast.error("Unable to share profile link");
      }
    } catch {
      toast.error("Could not copy profile link");
    }
  };

  const locationSummary = c.location
    ? placeLabel(c.location)
    : [c.city, c.country].filter(Boolean).join(", ");
  const basedIn = [c.city || c.location?.city, c.country || c.location?.country]
    .filter(Boolean)
    .join(", ");

  const handleOpenCollab = (serviceName?: string, price?: number | null) => {
    requireAuth("Sign in to hire or collaborate with creators.", () => {
      setSelectedService(serviceName);
      setSelectedPrice(price);
      setCollabOpen(true);
    });
  };

  return (
    <Layout>
      <section className="border-b border-border">
        <div className="page-shell py-8">
          <div className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Link to="/discover" search={emptyDiscover}>
              Discover
            </Link>
            <ChevronRight className="size-3 shrink-0" />
            <span>{c.category}</span>
            <ChevronRight className="size-3 shrink-0" />
            <span className="min-w-0 truncate">{c.name}</span>
          </div>
          <div className="grid gap-8 md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[310px_minmax(0,1fr)]">
            <CreatorPortrait
              creator={c}
              priority
              className="aspect-[4/4.5] rounded-xl shadow-elevated"
            />
            <div className="flex min-w-0 flex-col justify-center">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="break-words font-display text-3xl font-extrabold sm:text-5xl">
                      {c.name}
                    </h1>
                    {c.verified && (
                      <BadgeCheck className="size-6 shrink-0 fill-brand text-white" />
                    )}
                  </div>
                  <p className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="size-4 shrink-0" />
                    {c.category} creator{locationSummary ? ` · ${locationSummary}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => void copy()}
                    aria-label="Copy profile link"
                  >
                    <Copy />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => void shareProfile()}
                    aria-label="Share profile"
                  >
                    <Share2 />
                  </Button>
                </div>
              </div>

              <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground">{c.bio}</p>

              <div className="mt-6 flex flex-wrap gap-2">
                {c.platforms && c.platforms.length > 0 ? (
                  c.platforms.map((p) => (
                    <span
                      key={p}
                      className="flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold"
                    >
                      {p === "YouTube" ? (
                        <Youtube className="size-4 text-brand" />
                      ) : (
                        <Instagram className="size-4 text-brand" />
                      )}
                      {p}
                    </span>
                  ))
                ) : (
                  <span className="rounded-full bg-secondary px-3 py-2 text-xs text-muted-foreground font-medium">
                    No linked social platforms
                  </span>
                )}
                {c.languages && c.languages.length > 0
                  ? c.languages.map((l) => (
                      <span
                        key={l}
                        className="rounded-full bg-secondary px-3 py-2 text-xs font-bold"
                      >
                        {l}
                      </span>
                    ))
                  : null}
              </div>

              <div className="mt-7 grid grid-cols-2 border-y border-border py-4 text-center sm:grid-cols-3 sm:divide-x sm:divide-border">
                <div className="border-r border-border pr-2 sm:border-r-0 sm:px-2">
                  <strong className="font-display text-2xl">{c.followersLabel || "0"}</strong>
                  <span className="block text-xs text-muted-foreground">Followers</span>
                </div>
                <div className="pl-2 sm:px-2">
                  <strong className="font-display text-2xl">
                    {c.engagement ? `${c.engagement}%` : "0.0%"}
                  </strong>
                  <span className="block text-xs text-muted-foreground">Engagement</span>
                </div>
                <div className="col-span-2 mt-3 border-t border-border pt-3 sm:col-span-1 sm:mt-0 sm:border-t-0 sm:px-2 sm:pt-0">
                  <strong className="break-words font-display text-2xl">
                    {c.topAudience || c.country || c.location?.country || "Worldwide"}
                  </strong>
                  <span className="block text-xs text-muted-foreground">Primary Audience</span>
                </div>
              </div>

              <div className="mt-5 rounded-lg bg-secondary/70 p-4 text-sm">
                <strong>{basedIn ? `Based in ${basedIn}` : "Worldwide"}</strong>
                <p className="mt-1 text-muted-foreground">
                  Available for:{" "}
                  {c.serviceLocations && c.serviceLocations.length > 0
                    ? c.serviceLocations.join(" · ")
                    : "Remote collaborations"}
                  {c.travels ? " · Open to travel" : ""}
                </p>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <Button size="lg" onClick={() => handleOpenCollab()}>
                  <Send /> Request Collaboration
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => handleOpenCollab("Direct Message / Inquiry")}
                >
                  Contact
                </Button>
                <Button
                  size="lg"
                  variant={saved ? "secondary" : "ghost"}
                  onClick={handleToggleSave}
                >
                  <Bookmark className={saved ? "fill-brand text-brand" : ""} />{" "}
                  {saved ? "Saved" : "Save"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell py-16">
        {socialPosts.length > 0 && (
          <div className="mb-16">
            <SectionHeading
              eyebrow="Creator x Brand Showcase"
              title="Reels, Posts & Collaborations"
              copy="Live videos, campaign visuals, and accepted brand collabs."
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {socialPosts.map((post) => (
                <FeedPostCard key={post.id} post={post} />
              ))}
            </div>
          </div>
        )}
        <SectionHeading
          eyebrow="Selected work"
          title="Portfolio"
          copy="Recent campaign work, original stories and short-form content."
        />
        {c.portfolio && c.portfolio.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {c.portfolio.map((item, i) => {
              const isVideo = item.media_type === "VIDEO";
              const imgBroken = failedPortfolioIdx.has(i);
              const content = (
                <>
                  {item.media_url && !imgBroken ? (
                    isVideo ? (
                      <video
                        src={`${item.media_url}#t=0.5`}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <img
                        src={item.media_url}
                        alt={item.title || "Portfolio work"}
                        loading="lazy"
                        onError={() =>
                          setFailedPortfolioIdx((prev) => {
                            const next = new Set(prev);
                            next.add(i);
                            return next;
                          })
                        }
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    )
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-secondary p-4 text-center text-xs font-medium text-muted-foreground">
                      {item.title || "Showcase Item"}
                    </div>
                  )}
                  {isVideo && (
                    <span className="absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-full bg-ink/70 text-white">
                      <Play className="size-3 fill-current" />
                    </span>
                  )}
                  {(item.title || item.brand_name) && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 via-ink/40 to-transparent p-3 text-left text-white">
                      {item.brand_name && (
                        <p className="text-[10px] font-bold uppercase tracking-wider text-brand">
                          {item.brand_name}
                        </p>
                      )}
                      <h4 className="truncate text-sm font-bold">{item.title}</h4>
                    </div>
                  )}
                </>
              );

              return item.media_url ? (
                <button
                  key={item.id || i}
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  aria-label={`Preview ${item.title || (isVideo ? "video" : "portfolio item")}`}
                  className="group relative aspect-square w-full overflow-hidden rounded-lg border border-border bg-muted text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {content}
                </button>
              ) : (
                <div
                  key={item.id || i}
                  className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
                >
                  {content}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border p-12 text-center text-muted-foreground">
            <Film className="mx-auto size-10 text-muted-foreground/40 mb-3" />
            <h4 className="font-display text-lg font-bold">No portfolio pieces yet</h4>
            <p className="mt-1 text-sm">
              This creator hasn't published showcase media to their portfolio.
            </p>
          </div>
        )}
      </section>

      <section className="bg-secondary/60 py-16">
        <div className="page-shell">
          <SectionHeading eyebrow="Work together" title="Services" />
          {c.services && c.services.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {c.services.map((s) => (
                <article key={s.name} className="rounded-lg border border-border bg-background p-6">
                  <Film className="text-brand" />
                  <h3 className="mt-7 font-display text-xl font-bold">{s.name}</h3>
                  <p className="mt-2 min-h-12 text-sm leading-6 text-muted-foreground">
                    {s.description || "Custom deliverable package."}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                    <strong className="text-sm">
                      {s.price == null
                        ? "Contact for price"
                        : `From ${formatMoney(s.price, c.currency)}`}
                    </strong>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleOpenCollab(s.name, s.price)}
                    >
                      Enquire
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border bg-background p-8 text-center text-muted-foreground">
              <p className="text-sm">
                No standard packages listed yet. Contact {c.name} directly to request custom
                pricing.
              </p>
              <Button
                className="mt-4"
                variant="outline"
                size="sm"
                onClick={() => handleOpenCollab("Custom Inquiry")}
              >
                Inquire Directly
              </Button>
            </div>
          )}
        </div>
      </section>

      {((c.collaborations && c.collaborations.length > 0) ||
        (c.testimonials && c.testimonials.length > 0)) && (
        <section className="page-shell grid gap-12 py-16 lg:grid-cols-2">
          {c.collaborations && c.collaborations.length > 0 && (
            <div>
              <p className="eyebrow">Previous collaborations</p>
              <h2 className="font-display text-3xl font-extrabold">Brands in the story</h2>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {c.collaborations.map((x) => (
                  <div
                    key={x}
                    className="grid min-h-24 place-items-center break-words rounded-lg border border-border bg-card p-3 text-center font-display font-bold"
                  >
                    {x}
                  </div>
                ))}
              </div>
            </div>
          )}
          {c.testimonials && c.testimonials.length > 0 && (
            <div>
              <p className="eyebrow">Client notes</p>
              <h2 className="font-display text-3xl font-extrabold">Good work, remembered</h2>
              <div className="mt-6 grid gap-3">
                {c.testimonials.map((t) => (
                  <blockquote key={t.person} className="rounded-lg bg-brand-soft p-5">
                    <div className="flex gap-1 text-brand">
                      {[1, 2, 3, 4, 5].map((x) => (
                        <Star key={x} className="size-3 fill-current" />
                      ))}
                    </div>
                    <p className="mt-3 text-sm leading-6">“{t.quote}”</p>
                    <footer className="mt-3 text-xs text-muted-foreground">
                      <strong className="text-foreground">{t.person}</strong> · {t.role}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="page-shell">
        <div className="flex flex-col items-start justify-between gap-5 rounded-xl bg-ink p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="font-display text-3xl font-extrabold">Want the full numbers?</h2>
            <p className="mt-2 text-sm text-white/75">
              Download {c.name}'s media kit for audience and campaign details.
            </p>
          </div>
          <Button variant="secondary" onClick={handleOpenMediaKit}>
            <Download /> Request Media Kit
          </Button>
        </div>
      </section>

      {similar.length > 0 && (
        <section className="page-shell py-20">
          <SectionHeading eyebrow="Keep exploring" title="Similar creators" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((x) => (
              <CreatorCard key={x.slug} creator={x} />
            ))}
          </div>
        </section>
      )}

      {/* Media Kit Request Modal */}
      <Dialog open={mediaKitOpen} onOpenChange={setMediaKitOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-bold">
              Request {c.name}'s Media Kit
            </DialogTitle>
            <DialogDescription>
              We'll send the latest verified analytics, past campaign metrics, and rate cards to
              your email.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleMediaKitSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label
                htmlFor={`${mediaKitId}-name`}
                className="text-xs font-bold uppercase text-muted-foreground"
              >
                Your Name *
              </label>
              <input
                id={`${mediaKitId}-name`}
                required
                className="field"
                placeholder="Marketing Manager"
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor={`${mediaKitId}-email`}
                className="text-xs font-bold uppercase text-muted-foreground"
              >
                Work Email *
              </label>
              <input
                id={`${mediaKitId}-email`}
                required
                type="email"
                className="field"
                placeholder="name@brand.com"
                value={requesterEmail}
                onChange={(e) => setRequesterEmail(e.target.value)}
              />
            </div>
            <DialogFooter className="pt-3">
              <Button type="button" variant="ghost" onClick={() => setMediaKitOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={requestingKit}>
                {requestingKit ? "Sending..." : "Send Download Link"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Portfolio Lightbox Dialog */}
      <Dialog open={Boolean(previewItem)} onOpenChange={(open) => !open && setPreviewItem(null)}>
        <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto p-0">
          {previewItem && (
            <>
              <div className="relative bg-black">
                {previewItem.media_type === "VIDEO" ? (
                  <video
                    src={previewItem.media_url}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-[70vh] w-full object-contain"
                  />
                ) : (
                  <img
                    src={previewItem.media_url}
                    alt={previewItem.title || "Portfolio preview"}
                    className="max-h-[70vh] w-full object-contain"
                  />
                )}
              </div>
              <div className="p-5">
                <DialogHeader>
                  {previewItem.brand_name && (
                    <p className="text-xs font-bold uppercase tracking-wider text-brand">
                      {previewItem.brand_name}
                    </p>
                  )}
                  <DialogTitle className="pr-6 font-display text-xl font-bold">
                    {previewItem.title || "Portfolio Showcase"}
                  </DialogTitle>
                  <DialogDescription>
                    {previewItem.caption ||
                      [previewItem.format_tag, previewItem.media_type].filter(Boolean).join(" · ") ||
                      `${c.name}'s portfolio showcase item`}
                  </DialogDescription>
                </DialogHeader>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Live Collaboration Inquiry Dialog connecting to Django Backend */}
      <CollaborationDialog
        creator={c}
        open={collabOpen}
        onOpenChange={setCollabOpen}
        defaultService={selectedService}
        defaultPrice={selectedPrice}
      />
    </Layout>
  );
}
