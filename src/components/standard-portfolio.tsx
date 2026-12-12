import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  BriefcaseBusiness,
  ExternalLink,
  Globe,
  Languages,
  MapPin,
  Menu,
  Plane,
  Send,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CollaborationDialog } from "@/components/collaboration-dialog";
import { CreatorPortrait } from "@/components/marketplace";
import { formatMoney } from "@/data/marketplace";
import { useMarketplaceAuth } from "@/lib/auth";
import { formatFollowers } from "@/lib/formatters";
import type { PublicPortfolioData, PublicPortfolioServiceItem } from "@/services/portfolio-api";
import { trackPublicPortfolioView } from "@/services/portfolio-api";
import type { Creator } from "@/types/marketplace";

function toCreatorDialogModel(data: PublicPortfolioData): Creator {
  const c = data.creator;
  return {
    id: data.slug,
    slug: c.handle,
    handle: `@${c.handle.replace(/^@/, "")}`,
    name: c.name,
    category: c.categories[0] || "Creator",
    city: c.city || "Kerala",
    district: "",
    country: c.country || "India",
    remote: c.remote_available,
    travels: c.travel_available,
    location: {
      id: c.city || "kerala",
      city: c.city || "Kerala",
      district: "",
      region: "",
      country: c.country || "India",
      countryCode: "IN",
      lat: 0,
      lng: 0,
    },
    serviceLocations: c.city ? [c.city] : ["Remote"],
    languages: c.languages,
    platforms: c.social_accounts.map((s) => s.platform),
    followers: c.followers,
    followersLabel: c.followers_label,
    engagement: c.engagement_rate,
    bio: c.bio,
    about: c.about,
    verified: c.verified,
    available: c.available,
    currency: c.currency || "INR",
    startingPrice: c.services.reduce<number | null>(
      (min, s) => (s.price != null && (min == null || s.price < min) ? s.price : min),
      null,
    ),
    photo_url: c.avatar,
    joined: "",
    sprite: "",
    position: "50% 50%",
    accent: "brand",
    services: c.services.map((s, idx) => ({
      id: `${idx}-${s.name}`,
      name: s.name,
      description: s.description,
      price: s.price,
      currency: s.currency,
      delivery_time_days: s.delivery_time_days,
    })),
  };
}

export function StandardCreatorPortfolio({ data }: { data: PublicPortfolioData }) {
  const { requireAuth } = useMarketplaceAuth();
  const { creator } = data;
  const [collabOpen, setCollabOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [failedMediaIdx, setFailedMediaIdx] = useState<Set<number>>(() => new Set());
  const [selectedService, setSelectedService] = useState<string | undefined>();
  const [selectedPrice, setSelectedPrice] = useState<number | null | undefined>();

  useEffect(() => {
    void trackPublicPortfolioView(data.slug);
  }, [data.slug]);

  const creatorAdapter = useMemo(() => toCreatorDialogModel(data), [data]);
  const rootMarketplaceUrl = (
    ((typeof import.meta !== "undefined" &&
      (import.meta.env?.["VITE_MARKETPLACE_URL"] as string | undefined)) ||
      "https://influencers.com") as string
  ).replace(/\/+$/, "");

  const handleOpenCollaborate = (service?: PublicPortfolioServiceItem) => {
    requireAuth("Sign in to collaborate or send a campaign proposal.", () => {
      setSelectedService(service?.name);
      setSelectedPrice(service?.price);
      setCollabOpen(true);
    });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Standardized Brand Topbar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="page-shell flex h-16 items-center justify-between gap-2 sm:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <CreatorPortrait
              creator={creatorAdapter}
              className="size-9 shrink-0 rounded-full object-cover"
            />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate font-display text-base font-bold">
                <span className="truncate">{data.title || creator.name}</span>
                {creator.verified && <BadgeCheck className="size-4 shrink-0 text-brand" />}
              </p>
              <p className="truncate text-xs text-muted-foreground">@{creator.handle}</p>
            </div>
          </div>

          <nav aria-label="Portfolio navigation" className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <a href="#about" className="transition hover:text-foreground">
              About
            </a>
            <a href="#portfolio" className="transition hover:text-foreground">
              Portfolio
            </a>
            <a href="#services" className="transition hover:text-foreground">
              Services
            </a>
            <a href="#collaborations" className="transition hover:text-foreground">
              Collaborations
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {data.external_url && (
              <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
                <a href={data.external_url} target="_blank" rel="noopener noreferrer">
                  <Globe className="size-4" /> Website
                </a>
              </Button>
            )}
            <Button size="sm" className="px-2.5 sm:px-3" onClick={() => handleOpenCollaborate()}>
              <Send className="size-4" /> Collaborate
            </Button>
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open portfolio navigation"
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent className="w-[82vw] max-w-xs overflow-y-auto">
                <SheetHeader>
                  <SheetTitle className="font-display text-left">{data.title || creator.name}</SheetTitle>
                </SheetHeader>
                <nav aria-label="Mobile portfolio navigation" className="mt-6 grid gap-1">
                  {[
                    ["#about", "About"],
                    ["#portfolio", "Portfolio"],
                    ["#services", "Services"],
                    ["#collaborations", "Collaborations"],
                  ].map(([href, label]) => (
                    <a
                      key={href}
                      href={href}
                      onClick={() => setMobileNavOpen(false)}
                      className="rounded-md border-b border-border px-2 py-3 text-sm font-semibold hover:bg-secondary"
                    >
                      {label}
                    </a>
                  ))}
                  {data.external_url && (
                    <a
                      href={data.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileNavOpen(false)}
                      className="mt-2 inline-flex items-center gap-2 rounded-md px-2 py-3 text-sm font-semibold text-brand hover:bg-secondary"
                    >
                      <Globe className="size-4" /> Website
                    </a>
                  )}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main id="main-content">
      {/* Standardized Section 1: Hero */}
      <section className="page-shell pt-6">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-ink text-white shadow-elevated">
          {creator.cover && !coverFailed ? (
            <img
              src={creator.cover}
              alt={`${creator.name} banner`}
              onError={() => setCoverFailed(true)}
              className="h-64 w-full object-cover opacity-55 sm:h-80"
            />
          ) : (
            <div className="h-56 w-full bg-gradient-to-br from-ink via-ink/90 to-brand/40 sm:h-72" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

          <div className="relative -mt-20 flex flex-col gap-5 px-6 pb-8 sm:flex-row sm:items-end sm:justify-between sm:px-10 sm:pb-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <CreatorPortrait
                creator={creatorAdapter}
                className="size-24 shrink-0 rounded-2xl border-4 border-background object-cover shadow-lg sm:size-28"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {creator.categories.map((cat) => (
                    <span
                      key={cat}
                      className="rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur"
                    >
                      {cat}
                    </span>
                  ))}
                  {creator.available && (
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      Available for campaigns
                    </span>
                  )}
                </div>

                <h1 className="mt-2 flex flex-wrap items-center gap-2 break-words font-display text-3xl font-extrabold sm:text-5xl">
                  {data.title || creator.name}
                  {creator.verified && <BadgeCheck className="size-6 shrink-0 text-brand" />}
                </h1>

                {(data.tagline || creator.bio) && (
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-white/85 sm:text-base">
                    {data.tagline || creator.bio}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-white/75">
                  {(creator.city || creator.country) && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-brand" />
                      {[creator.city, creator.country].filter(Boolean).join(", ")}
                    </span>
                  )}
                  {creator.languages.length > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <Languages className="size-3.5 text-brand" />
                      {creator.languages.join(", ")}
                    </span>
                  )}
                  {(creator.travel_available || creator.remote_available) && (
                    <span className="inline-flex items-center gap-1.5">
                      <Plane className="size-3.5 text-brand" />
                      {[
                        creator.remote_available ? "Remote Ready" : "",
                        creator.travel_available ? "On-Site Travel" : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button size="lg" variant="secondary" onClick={() => handleOpenCollaborate()}>
                <Send className="size-4" /> Hire / Collaborate
              </Button>
              {data.external_url && (
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                  asChild
                >
                  <a href={data.external_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="size-4" /> External Site
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Standardized Section 2: About & Social Audience */}
      <section id="about" className="page-shell py-12">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
            <p className="eyebrow">About</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold">Creator Introduction</h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted-foreground">
              {creator.about ||
                creator.bio ||
                `${creator.name} is a verified creator on Influencers.com.`}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
            <p className="eyebrow">Audience Reach</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold">Social Channels</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border bg-muted/40 p-3 sm:p-4">
                <p className="text-xs text-muted-foreground">Total Reach</p>
                <p className="mt-1 flex items-center gap-1.5 font-display text-lg font-extrabold sm:text-2xl">
                  <Users className="size-4 shrink-0 text-brand sm:size-5" />
                  {creator.followers_label || formatFollowers(creator.followers)}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/40 p-3 sm:p-4">
                <p className="text-xs text-muted-foreground">Avg. Engagement</p>
                <p className="mt-1 font-display text-lg font-extrabold sm:text-2xl">
                  {creator.engagement_rate ? `${creator.engagement_rate}%` : "—"}
                </p>
              </div>
            </div>

            {creator.social_accounts.length > 0 && (
              <div className="mt-4 space-y-2.5">
                {creator.social_accounts.map((acc) => {
                  const content = (
                    <>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 font-semibold">
                          <span>{acc.platform}</span>
                          {acc.is_verified && <BadgeCheck className="size-3.5 text-brand" />}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          @{acc.username.replace(/^@/, "")}
                        </p>
                      </div>
                      <div className="shrink-0 text-right text-xs">
                        <p className="font-bold">{formatFollowers(acc.followers_count)}</p>
                        <p className="text-muted-foreground">
                          {acc.engagement_rate ? `${acc.engagement_rate}% ER` : ""}
                        </p>
                      </div>
                    </>
                  );
                  return acc.profile_url ? (
                    <a
                      key={`${acc.platform}-${acc.username}`}
                      href={acc.profile_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-lg border border-border px-3.5 py-2.5 text-sm transition hover:border-brand hover:bg-muted/30"
                    >
                      {content}
                    </a>
                  ) : (
                    <div
                      key={`${acc.platform}-${acc.username}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border px-3.5 py-2.5 text-sm"
                    >
                      {content}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Standardized Section 3: Portfolio Showcase */}
      <section id="portfolio" className="page-shell py-6">
        <div className="mb-6">
          <p className="eyebrow">Selected Work</p>
          <h2 className="font-display text-3xl font-extrabold">Portfolio</h2>
        </div>

        {creator.portfolio.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {creator.portfolio.map((item, idx) => (
              <article
                key={`${item.title}-${idx}`}
                className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
              >
                <div className="aspect-[4/3] overflow-hidden bg-muted">
                  {item.media_type === "VIDEO" || item.media_type === "REEL" ? (
                    <video
                      src={item.media_url}
                      controls
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : !failedMediaIdx.has(idx) ? (
                    <img
                      src={item.media_url}
                      alt={item.title}
                      loading="lazy"
                      onError={() =>
                        setFailedMediaIdx((prev) => {
                          const next = new Set(prev);
                          next.add(idx);
                          return next;
                        })
                      }
                      className="h-full w-full object-cover transition duration-300 hover:scale-105"
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-xs text-muted-foreground">
                      Preview unavailable
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <span>{item.format_tag || item.media_type}</span>
                    {item.brand_name && <span className="text-brand">{item.brand_name}</span>}
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-bold">{item.title}</h3>
                  {item.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {item.description}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Portfolio items will appear here as soon as {creator.name} publishes showcase work.
          </div>
        )}
      </section>

      {/* Standardized Section 4: Services & Packages */}
      <section id="services" className="page-shell py-12">
        <div className="mb-6">
          <p className="eyebrow">Work Together</p>
          <h2 className="font-display text-3xl font-extrabold">Services & Packages</h2>
        </div>

        {creator.services.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {creator.services.map((srv, idx) => (
              <div
                key={`${srv.name}-${idx}`}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-lg font-bold">{srv.name}</h3>
                    <BriefcaseBusiness className="size-5 shrink-0 text-brand" />
                  </div>
                  {srv.description && (
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {srv.description}
                    </p>
                  )}
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                  <div>
                    <p className="font-display text-xl font-extrabold">
                      {srv.price != null ? formatMoney(srv.price, srv.currency) : "Custom quote"}
                    </p>
                    {srv.delivery_time_days > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {srv.delivery_time_days} day turnaround
                      </p>
                    )}
                  </div>
                  <Button size="sm" variant="outline" onClick={() => handleOpenCollaborate(srv)}>
                    Request
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Custom campaign packages available upon inquiry.
            </p>
            <Button className="mt-4" onClick={() => handleOpenCollaborate()}>
              Request Custom Proposal
            </Button>
          </div>
        )}
      </section>

      {/* Standardized Section 5: Collaborations & Testimonials */}
      {(creator.collaborations.length > 0 || creator.testimonials.length > 0) && (
        <section id="collaborations" className="page-shell pb-12">
          <div className="grid gap-6 lg:grid-cols-2">
            {creator.collaborations.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
                <p className="eyebrow">Brand Partners</p>
                <h2 className="mt-1 font-display text-2xl font-extrabold">Past Collaborations</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {creator.collaborations.map((brand) => (
                    <span
                      key={brand}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3.5 py-1.5 text-xs font-semibold"
                    >
                      <Sparkles className="size-3.5 text-brand" />
                      {brand}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {creator.testimonials.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
                <p className="eyebrow">Feedback</p>
                <h2 className="mt-1 font-display text-2xl font-extrabold">Client Testimonials</h2>
                <div className="mt-4 space-y-4">
                  {creator.testimonials.map((t, idx) => (
                    <blockquote
                      key={idx}
                      className="rounded-lg border border-border bg-muted/30 p-4 text-sm"
                    >
                      <p className="flex items-center gap-1 text-brand" aria-label="5 out of 5 stars">
                        <Star className="size-3.5 fill-current" aria-hidden="true" />
                        <Star className="size-3.5 fill-current" aria-hidden="true" />
                        <Star className="size-3.5 fill-current" aria-hidden="true" />
                        <Star className="size-3.5 fill-current" aria-hidden="true" />
                        <Star className="size-3.5 fill-current" aria-hidden="true" />
                      </p>
                      <p className="mt-2 italic text-foreground">“{t.quote || t.text || ""}”</p>
                      {(t.author || t.company) && (
                        <footer className="mt-2 text-xs font-semibold text-muted-foreground">
                          {[t.author, t.company || t.role].filter(Boolean).join(" · ")}
                        </footer>
                      )}
                    </blockquote>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      </main>

      {/* Standardized Footer */}
      <footer className="border-t border-border bg-muted/30 py-10">
        <div className="page-shell flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="font-display text-lg font-bold">{data.title || creator.name}</p>
            <p className="text-xs text-muted-foreground">
              Standardized creator portfolio hosted on Influencers.com
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button size="sm" className="max-w-full" onClick={() => handleOpenCollaborate()}>
              <Send className="size-4 shrink-0" /> <span className="truncate">Contact {creator.name}</span>
            </Button>
            <a
              href={rootMarketplaceUrl}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              Powered by Influencers.com
            </a>
          </div>
        </div>
      </footer>

      <CollaborationDialog
        creator={creatorAdapter}
        open={collabOpen}
        onOpenChange={setCollabOpen}
        defaultService={selectedService}
        defaultPrice={selectedPrice}
      />
    </div>
  );
}
