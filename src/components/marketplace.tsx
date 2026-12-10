import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  BadgeCheck,
  Bookmark,
  BriefcaseBusiness,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Copy,
  Facebook,
  Film,
  Grid2X2,
  Heart,
  Instagram,
  Linkedin,
  List,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Users,
  Youtube,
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
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useThemeMode } from "@/lib/theme";
import { useMarketplaceAuth } from "@/lib/auth";
import { getBusinessHubUrl, getCreatorHubUrl, getSiteUrl } from "@/lib/env";
import {
  campaignBudget,
  campaignLocation,
  languages,
  placeLabel,
  platforms,
} from "@/data/marketplace";
import type { Campaign, Creator, Place, Category } from "@/types/marketplace";
import {
  getMarketplaceCategories,
  getMarketplaceCreators,
  getMarketplaceLocations,
} from "@/services/marketplace-api";
import { CampaignDetailDialog } from "@/components/campaign-dialog";

export const CREATOR_HUB_URL = getCreatorHubUrl();
export const BUSINESS_HUB_URL = getBusinessHubUrl();
export const SITE_URL = getSiteUrl();

export const SAVED_STORAGE_KEY = "ic-saved-creators";
export const SAVED_EVENT = "ic-saved-creators-changed";

export function getSavedCreators(): Creator[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function toggleSavedCreator(creator: Creator): boolean {
  if (typeof window === "undefined") return false;
  try {
    const current = getSavedCreators();
    const exists = current.some((c) => c.slug === creator.slug);
    let updated: Creator[];
    if (exists) {
      updated = current.filter((c) => c.slug !== creator.slug);
    } else {
      updated = [creator, ...current];
    }
    localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(SAVED_EVENT));
    return !exists;
  } catch {
    return false;
  }
}

export const pageMeta = (title: string, description: string) => ({
  meta: [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      className={cn(
        "font-display text-lg font-extrabold tracking-normal whitespace-nowrap sm:text-xl",
        light ? "text-white" : "text-foreground",
      )}
      aria-label="Influencers.com home"
    >
      Influencers<span className="text-brand">.</span>com
    </Link>
  );
}

const nav = [
  { label: "Discover", to: "/discover" },
  { label: "Explore Feed", to: "/feed" },
  { label: "Categories", to: "/categories" },
  { label: "Campaigns", to: "/campaigns" },
  { label: "For Businesses", to: "/for-businesses" },
  { label: "For Influencers", to: "/for-influencers" },
] as const;

export function SavedCreatorsDrawer() {
  const [open, setOpen] = useState(false);
  const [removingSlug, setRemovingSlug] = useState<string | null>(null);
  const {
    isAuthenticated,
    savedCreators,
    toggleSaveCreator,
    openLoginModal,
    openTargetPortalWithSSO,
  } = useMarketplaceAuth();

  const handleRemove = async (creator: Creator) => {
    setRemovingSlug(creator.slug);
    try {
      const stillSaved = await toggleSaveCreator(creator);
      if (!stillSaved) {
        toast(`${creator.name} removed from saved creators`, {
          action: {
            label: "Undo",
            onClick: () => void toggleSaveCreator(creator),
          },
        });
      }
    } finally {
      setRemovingSlug((prev) => (prev === creator.slug ? null : prev));
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="relative gap-1.5 font-bold"
          aria-label="Saved creators"
        >
          <Bookmark className="size-4 text-brand" />
          <span className="hidden sm:inline">Saved</span>
          {isAuthenticated && savedCreators.length > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-brand text-[10px] font-bold text-white">
              {savedCreators.length}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="flex w-full flex-col justify-between overflow-y-auto sm:max-w-md">
        <div className="flex min-h-0 flex-1 flex-col">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2 font-display">
              <Bookmark className="size-5 fill-brand text-brand" />
              Saved Creators ({savedCreators.length})
            </SheetTitle>
          </SheetHeader>
          <div className="mt-6 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
            {!isAuthenticated ? (
              <div className="space-y-3 py-12 text-center text-muted-foreground">
                <Bookmark className="mx-auto mb-2 size-10 text-muted-foreground/30" />
                <p className="text-sm font-semibold text-foreground">
                  Sign in to access your saved creators
                </p>
                <p className="text-xs">
                  Save creators across visits and sync your shortlists straight into Business Suite.
                </p>
                <Button
                  size="sm"
                  onClick={() => {
                    setOpen(false);
                    openLoginModal({
                      initialPortal: "business",
                      reason: "Sign in to view and manage your saved creator shortlist.",
                    });
                  }}
                >
                  Sign in to Continue
                </Button>
              </div>
            ) : savedCreators.length === 0 ? (
              <div className="space-y-3 py-12 text-center text-muted-foreground">
                <Bookmark className="mx-auto mb-2 size-10 text-muted-foreground/30" />
                <p className="text-sm font-medium text-foreground">Your saved list is empty.</p>
                <p className="text-xs">
                  Bookmark creators on discover or profile pages to save them here.
                </p>
                <Button size="sm" variant="outline" asChild onClick={() => setOpen(false)}>
                  <Link to="/discover">Discover creators</Link>
                </Button>
              </div>
            ) : (
              savedCreators.map((c) => (
                <div
                  key={c.slug}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <CreatorPortrait creator={c} className="size-11 shrink-0 rounded-full" />
                    <div className="min-w-0">
                      <Link
                        to="/creator/$slug"
                        params={{ slug: c.slug }}
                        onClick={() => setOpen(false)}
                        className="block truncate text-sm font-bold hover:text-brand"
                      >
                        {c.name}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {[c.category, c.city || c.location?.city, c.followersLabel]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={removingSlug === c.slug}
                    onClick={() => void handleRemove(c)}
                    className="shrink-0 text-xs text-muted-foreground hover:text-destructive"
                  >
                    {removingSlug === c.slug ? "Removing..." : "Remove"}
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>

        {isAuthenticated && savedCreators.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-border pt-4">
            <Button
              className="w-full"
              onClick={() => {
                setOpen(false);
                void openTargetPortalWithSSO("business", "/campaigns/new");
              }}
            >
              Post Campaign for Saved Creators
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              Automatically opens Business Suite with your synced shortlist.
            </p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { isDark, toggleTheme } = useThemeMode();
  const { user, isAuthenticated, openLoginModal, logout, openTargetPortalWithSSO } =
    useMarketplaceAuth();
  const portalTarget: "creator" | "business" = user?.role === "BUSINESS" ? "business" : "creator";
  const portalLabel = user?.role === "BUSINESS" ? "Business Suite" : "Creator Hub";

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[84rem] items-center justify-between gap-2 px-4 sm:h-18 sm:px-6">
        <div className="min-w-0 shrink-0">
          <Brand />
        </div>
        <nav
          aria-label="Primary navigation"
          className="hidden min-w-0 items-center justify-center gap-0.5 xl:flex"
        >
          {nav.map((x) => (
            <Link
              key={x.to}
              to={x.to}
              activeProps={{ className: "bg-secondary text-foreground" }}
              className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-semibold text-muted-foreground transition hover:bg-secondary hover:text-foreground 2xl:px-3.5 2xl:text-sm"
            >
              {x.label}
            </Link>
          ))}
        </nav>
        <div className="hidden shrink-0 items-center gap-1.5 xl:flex">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            title={isDark ? "Switch to Light Mode" : "Switch to Night Mode"}
            aria-label={isDark ? "Switch to Light Mode" : "Switch to Night Mode"}
          >
            {isDark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
          </Button>
          <SavedCreatorsDrawer />
          {isAuthenticated && user ? (
            <>
              <div className="flex items-center gap-2 rounded-full border border-border bg-secondary/50 py-1 pl-1.5 pr-2.5">
                <img
                  src={
                    user.avatar_url ||
                    `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(user.display_name || user.email)}`
                  }
                  alt={user.display_name}
                  loading="lazy"
                  onError={(e) => {
                    const fallback = `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(user.display_name || user.email)}`;
                    if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                  }}
                  className="size-6 rounded-full object-cover"
                />
                <span className="max-w-28 truncate text-xs font-bold">{user.display_name}</span>
              </div>
              {user.role !== "STAFF" && user.role !== "SUPER_ADMIN" && (
                <Button
                  size="sm"
                  className="whitespace-nowrap px-3"
                  onClick={() => void openTargetPortalWithSSO(portalTarget, "/")}
                >
                  Open {portalLabel}
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="size-4" />
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="whitespace-nowrap px-2.5"
                onClick={() => openLoginModal({ initialPortal: "business" })}
              >
                Log in
              </Button>
              <Button variant="outline" size="sm" className="whitespace-nowrap px-3" asChild>
                <a href={`${CREATOR_HUB_URL}/signup`}>Join as Influencer</a>
              </Button>
              <Button size="sm" className="whitespace-nowrap px-3.5" asChild>
                <Link to="/for-businesses">For Business</Link>
              </Button>
            </>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1 xl:hidden sm:gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 sm:size-9"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to Light Mode" : "Switch to Night Mode"}
          >
            {isDark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
          </Button>
          <SavedCreatorsDrawer />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 sm:size-9"
                aria-label="Open menu"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent className="w-[88vw] max-w-sm overflow-y-auto border-l-border">
              <SheetHeader>
                <SheetTitle>
                  <Brand />
                </SheetTitle>
              </SheetHeader>
              <nav aria-label="Mobile navigation" className="mt-8 grid gap-1">
                {nav.map((x) => (
                  <Link
                    key={x.to}
                    to={x.to}
                    activeProps={{
                      "aria-current": "page",
                      className: "text-brand",
                    }}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between border-b border-border py-3.5 text-base font-bold"
                  >
                    {x.label}
                    <ChevronRight className="size-5" />
                  </Link>
                ))}
              </nav>
              <div className="mt-6 grid gap-2.5">
                {isAuthenticated && user ? (
                  <>
                    <div className="flex items-center gap-2.5 rounded-lg border border-border bg-secondary/40 p-3">
                      <img
                        src={
                          user.avatar_url ||
                          `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(user.display_name || user.email)}`
                        }
                        alt={user.display_name}
                        loading="lazy"
                        onError={(e) => {
                          const fallback = `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(user.display_name || user.email)}`;
                          if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                        }}
                        className="size-9 rounded-full object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{user.display_name}</p>
                        <p className="text-[11px] text-muted-foreground">{user.role}</p>
                      </div>
                    </div>
                    {user.role !== "STAFF" && user.role !== "SUPER_ADMIN" && (
                      <Button
                        onClick={() => {
                          setOpen(false);
                          void openTargetPortalWithSSO(portalTarget, "/");
                        }}
                      >
                        Open {portalLabel}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => {
                        setOpen(false);
                        logout();
                      }}
                    >
                      <LogOut className="size-4" /> Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      onClick={() => {
                        setOpen(false);
                        openLoginModal({ initialPortal: "business" });
                      }}
                    >
                      Log in (Creator / Business)
                    </Button>
                    <Button variant="outline" asChild>
                      <a href={`${CREATOR_HUB_URL}/signup`}>Join as Influencer</a>
                    </Button>
                    <Button variant="ghost" asChild onClick={() => setOpen(false)}>
                      <Link to="/for-businesses">For Business</Link>
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

const SOCIAL_LINKS = [
  { label: "Instagram", href: "https://www.instagram.com/influencerscom", Icon: Instagram },
  { label: "YouTube", href: "https://www.youtube.com/@influencerscom", Icon: Youtube },
  { label: "Facebook", href: "https://www.facebook.com/influencerscom", Icon: Facebook },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/influencerscom", Icon: Linkedin },
] as const;

const POLICY_DOCS = {
  privacy: {
    title: "Privacy Policy",
    summary: "How Influencers.com handles creator, brand, and visitor data.",
    body: "We collect only the profile details, analytics signals, and inquiry messages needed to connect creators and businesses. Saved shortlists and collaboration proposals are stored securely on your account, and we never sell personal contact information to third parties.",
  },
  terms: {
    title: "Terms of Service",
    summary: "Terms governing use of the Influencers.com public marketplace.",
    body: "Creators and businesses are responsible for accurate profile metrics, campaign briefs, and deliverable agreements. All collaborations initiated through the marketplace must follow applicable advertising disclosure laws and fair-dealing standards.",
  },
  guidelines: {
    title: "Community Guidelines",
    summary: "Standards for authentic creator and brand collaborations.",
    body: "Publish genuine portfolio work, represent audience metrics honestly, and keep collaboration communications respectful and professional. Misleading engagement claims, spam inquiries, or off-platform circumvention violate community standards.",
  },
} as const;

type PolicyDocKey = keyof typeof POLICY_DOCS;

export function Footer() {
  const [policyOpen, setPolicyOpen] = useState<PolicyDocKey | null>(null);
  const activePolicy = policyOpen ? POLICY_DOCS[policyOpen] : null;

  return (
    <footer className="mt-20 border-t border-border bg-ink text-white">
      <div className="page-shell grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Brand light />
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/65">
            The visual marketplace for discovering creators and building collaborations anywhere in
            the world.
          </p>
          <div className="mt-5 flex gap-2">
            {SOCIAL_LINKS.map(({ label, href, Icon }) => (
              <Button
                key={label}
                variant="footer"
                size="icon"
                asChild
                aria-label={`Influencers.com on ${label}`}
              >
                <a href={href} target="_blank" rel="noopener noreferrer">
                  <Icon />
                </a>
              </Button>
            ))}
          </div>
        </div>
        <div>
          <p className="font-bold">Explore</p>
          <div className="mt-4 grid gap-3 text-sm text-white/65">
            {nav.slice(0, 3).map((x) => (
              <Link key={x.to} to={x.to} className="hover:text-white">
                {x.label}
              </Link>
            ))}
            <a href={`${CREATOR_HUB_URL}/signup`} className="hover:text-white">
              Creator Portal
            </a>
            <a href={`${BUSINESS_HUB_URL}/signup`} className="hover:text-white">
              Business Portal
            </a>
          </div>
        </div>
        <div>
          <p className="font-bold">Made for every market</p>
          <p className="mt-4 text-sm leading-6 text-white/65">
            Dubai · London · New York · Singapore · Kochi
            <br />
            and creators in any city, worldwide.
          </p>
          <p className="mt-4 text-xs text-white/70">
            Connecting brands with verified local and global creator voices.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="page-shell flex flex-col gap-2 py-5 text-xs text-white/70 sm:flex-row sm:justify-between">
          <span>© 2026 Influencers.com</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPolicyOpen("privacy")}
              className="transition hover:text-white hover:underline underline-offset-4"
            >
              Privacy
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setPolicyOpen("terms")}
              className="transition hover:text-white hover:underline underline-offset-4"
            >
              Terms
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setPolicyOpen("guidelines")}
              className="transition hover:text-white hover:underline underline-offset-4"
            >
              Community guidelines
            </button>
          </div>
        </div>
      </div>

      <Dialog open={Boolean(activePolicy)} onOpenChange={(open) => !open && setPolicyOpen(null)}>
        <DialogContent className="max-w-lg">
          {activePolicy && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-xl font-bold">
                  {activePolicy.title}
                </DialogTitle>
                <DialogDescription>{activePolicy.summary}</DialogDescription>
              </DialogHeader>
              <p className="text-sm leading-6 text-muted-foreground">{activePolicy.body}</p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </footer>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[1200] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-foreground focus:shadow-elevated focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main-content">{children}</main>
      <Footer />
    </>
  );
}

export function CreatorPortrait({
  creator,
  className,
  priority = false,
}: {
  creator: Creator;
  className?: string;
  priority?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const photo = creator.photo_url;
  const cityText = creator.city || creator.location?.city || "";
  const ariaLabel = `${creator.name}, ${creator.category} creator${cityText ? ` in ${cityText}` : ""}`;

  useEffect(() => {
    setImgFailed(false);
  }, [photo]);

  if (photo && !imgFailed) {
    return (
      <img
        src={photo}
        alt={ariaLabel}
        loading={priority ? "eager" : "lazy"}
        onError={() => setImgFailed(true)}
        className={cn("overflow-hidden bg-muted object-cover", className)}
      />
    );
  }
  if (creator.sprite) {
    return (
      <div
        role="img"
        aria-label={ariaLabel}
        data-priority={priority || undefined}
        className={cn("overflow-hidden bg-muted bg-no-repeat", className)}
        style={{
          backgroundImage: `url(${creator.sprite})`,
          backgroundSize: "400% auto",
          backgroundPosition: creator.position || "0% 0%",
        }}
      />
    );
  }
  const initials = creator.name
    ? creator.name
        .split(" ")
        .map((n) => n[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "CR";
  return (
    <div
      role="img"
      aria-label={ariaLabel}
      data-priority={priority || undefined}
      className={cn(
        "overflow-hidden bg-brand-soft/90 flex items-center justify-center font-display font-bold text-brand select-none",
        className,
      )}
    >
      <span className="text-base tracking-wider">{initials}</span>
    </div>
  );
}

function PlatformIcon({ name }: { name: string }) {
  const Icon =
    name === "YouTube"
      ? Youtube
      : name === "Instagram"
        ? Instagram
        : name === "Facebook"
          ? Facebook
          : Film;
  return (
    <span
      title={name}
      className="grid size-7 place-items-center rounded-full bg-secondary text-muted-foreground"
    >
      <Icon className="size-3.5" />
    </span>
  );
}

export function CreatorCard({ creator, compact = false }: { creator: Creator; compact?: boolean }) {
  const { isAuthenticated, savedCreatorSlugs, toggleSaveCreator } = useMarketplaceAuth();
  const cleanSlug = (creator.handle || creator.slug || "").replace(/^@/, "").toLowerCase();
  const saved = isAuthenticated && savedCreatorSlugs.has(cleanSlug);
  const cardLocation = [
    creator.city || creator.location?.city,
    creator.location?.countryCode || creator.country,
  ]
    .filter(Boolean)
    .join(", ");

  const handleToggleSave = () => {
    void toggleSaveCreator(creator);
  };

  if (compact)
    return (
      <article className="group grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-4 sm:grid-cols-[88px_minmax(0,1fr)_auto] sm:gap-4">
        <CreatorPortrait creator={creator} className="aspect-square rounded-lg" />
        <div className="min-w-0">
          <Link
            to="/creator/$slug"
            params={{ slug: creator.slug }}
            className="flex items-center gap-1 font-display text-lg font-bold hover:text-brand"
          >
            <span className="truncate">{creator.name}</span>
            {creator.verified && <BadgeCheck className="size-4 shrink-0 fill-brand text-white" />}
          </Link>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {[creator.category, cardLocation].filter(Boolean).join(" · ")} ·{" "}
            {creator.followersLabel} followers · {creator.engagement}% engagement
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleToggleSave}
            aria-label={saved ? "Remove from saved" : "Save creator"}
          >
            <Bookmark className={cn("size-4", saved && "fill-brand text-brand")} />
          </Button>
          <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
            <Link to="/creator/$slug" params={{ slug: creator.slug }}>
              View profile
            </Link>
          </Button>
        </div>
      </article>
    );
  return (
    <article className="creator-card group">
      <div className="relative">
        <CreatorPortrait creator={creator} className="aspect-[4/4.5] rounded-t-lg" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ink/70 to-transparent" />
        <button
          aria-label={saved ? "Remove from saved" : "Save creator"}
          onClick={handleToggleSave}
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-background/90 text-foreground shadow-sm backdrop-blur transition hover:scale-105"
        >
          <Bookmark className={cn("size-4", saved && "fill-brand text-brand")} />
        </button>
        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <h3 className="truncate font-display text-xl font-bold">{creator.name}</h3>
              {creator.verified && <BadgeCheck className="size-4 shrink-0 fill-brand text-white" />}
            </div>
            <p className="truncate text-xs text-white/80">
              {[creator.category, cardLocation].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="flex shrink-0">
            {creator.platforms.slice(0, 2).map((p) => (
              <PlatformIcon key={p} name={p} />
            ))}
          </div>
        </div>
      </div>
      <div className="p-4">
        <div className="grid grid-cols-2 divide-x divide-border rounded-md bg-secondary/70 py-2 text-center">
          <div>
            <strong className="block text-sm">{creator.followersLabel}</strong>
            <span className="text-[11px] text-muted-foreground">Followers</span>
          </div>
          <div>
            <strong className="block text-sm">{creator.engagement}%</strong>
            <span className="text-[11px] text-muted-foreground">Engagement</span>
          </div>
        </div>
        <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">
          {creator.bio || "Content creator and digital storyteller."}
        </p>
        <Button asChild variant="outline" className="mt-4 w-full">
          <Link to="/creator/$slug" params={{ slug: creator.slug }}>
            View Profile <ChevronRight />
          </Link>
        </Button>
      </div>
    </article>
  );
}
export function CreatorGrid({
  items = [],
  compact = false,
}: {
  items?: Creator[];
  compact?: boolean;
}) {
  return (
    <div className={compact ? "grid" : "grid gap-5 sm:grid-cols-2 xl:grid-cols-3"}>
      {items.map((c) => (
        <CreatorCard key={c.slug} creator={c} compact={compact} />
      ))}
    </div>
  );
}

const RECENT_KEY = "ic-recent-searches";
export function SearchBar({ large = false }: { large?: boolean }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [focused, setFocused] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [featuredCreators, setFeaturedCreators] = useState<Creator[]>([]);
  const [liveSuggestions, setLiveSuggestions] = useState<Creator[]>([]);
  const [searchingCreators, setSearchingCreators] = useState(false);
  const [categoryList, setCategoryList] = useState<Category[]>([]);
  const [locationList, setLocationList] = useState<Place[]>([]);
  const navigate = useNavigate();
  const q = query.toLowerCase().trim();

  useEffect(() => {
    let active = true;
    getMarketplaceCategories()
      .then((cats) => {
        if (active && cats) setCategoryList(cats);
      })
      .catch(() => {});
    getMarketplaceLocations()
      .then((locs) => {
        if (active && locs) setLocationList(locs);
      })
      .catch(() => {});
    getMarketplaceCreators({ page_size: 3 })
      .then((res) => {
        if (active && res) setFeaturedCreators(res.slice(0, 3));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!q) {
      setLiveSuggestions([]);
      setSearchingCreators(false);
      return;
    }
    let active = true;
    setSearchingCreators(true);
    const timer = setTimeout(() => {
      getMarketplaceCreators({ q })
        .then((res) => {
          if (active && res) setLiveSuggestions(res.slice(0, 5));
        })
        .catch(() => {
          if (active) setLiveSuggestions([]);
        })
        .finally(() => {
          if (active) setSearchingCreators(false);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [q]);

  const suggestions = useMemo(() => {
    if (q) return liveSuggestions;
    return featuredCreators;
  }, [q, liveSuggestions, featuredCreators]);
  const catMatches = useMemo(
    () =>
      q
        ? categoryList.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 4)
        : categoryList.slice(0, 5),
    [q, categoryList],
  );
  const placeMatches = useMemo(
    () =>
      q
        ? locationList.filter((p) => placeLabel(p).toLowerCase().includes(q)).slice(0, 4)
        : locationList.slice(0, 4),
    [q, locationList],
  );
  const go = (search: Partial<DiscoverSearch>) =>
    navigate({ to: "/discover", search: { ...emptyDiscover, ...search } });
  const submit = () => {
    if (query.trim()) {
      const next = [query.trim(), ...recent.filter((r) => r !== query.trim())].slice(0, 4);
      setRecent(next);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    }
    go({ q: query, category, location });
  };
  return (
    <div className="relative">
      <div className={cn("search-shell", large && "shadow-search")}>
        <label className="search-field">
          <Search />
          <span>
            <small>Search creators</small>
            <input
              value={query}
              onFocus={() => {
                setFocused(true);
                try {
                  setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"));
                } catch {
                  /* ignore */
                }
              }}
              onBlur={() => setTimeout(() => setFocused(false), 150)}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder="Name, niche or city"
            />
          </span>
        </label>
        <label className="search-field hidden sm:flex">
          <Sparkles />
          <span>
            <small>Category</small>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categoryList.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </span>
        </label>
        <label className="search-field hidden md:flex">
          <MapPin />
          <span>
            <small>Location</small>
            <select value={location} onChange={(e) => setLocation(e.target.value)}>
              <option value="">Anywhere</option>
              {locationList.map((p) => (
                <option key={p.id} value={p.id}>
                  {[p.city, p.countryCode].filter(Boolean).join(", ")}
                </option>
              ))}
            </select>
          </span>
        </label>
        <Button
          size={large ? "lg" : "default"}
          className={cn(large && "px-3.5 sm:px-8")}
          onClick={submit}
        >
          <Search />
          <span className="hidden sm:inline">Discover</span>
        </Button>
      </div>
      {focused && (
        <div className="absolute inset-x-0 top-[calc(100%+8px)] z-[1100] grid max-h-[65dvh] gap-1 overflow-y-auto rounded-lg border border-border bg-background p-2 text-foreground shadow-elevated sm:grid-cols-2">
          <div>
            <p className="px-3 py-2 text-xs font-bold uppercase text-muted-foreground">
              {query ? "Creators" : "Popular creators"}
            </p>
            {suggestions.map((c) => {
              const locText = [c.city || c.location?.city, c.location?.countryCode || c.country]
                .filter(Boolean)
                .join(", ");
              return (
                <Link
                  key={c.slug}
                  to="/creator/$slug"
                  params={{ slug: c.slug }}
                  className="flex items-center gap-3 rounded-md p-2 hover:bg-secondary"
                >
                  <CreatorPortrait creator={c} className="size-10 shrink-0 rounded-full" />
                  <span className="min-w-0">
                    <strong className="block truncate text-sm">{c.name}</strong>
                    <small className="block truncate text-muted-foreground">
                      {[c.category, locText].filter(Boolean).join(" · ")}
                    </small>
                  </span>
                </Link>
              );
            })}
            {query && searchingCreators && (
              <p className="px-3 py-2 text-sm text-muted-foreground">Searching creators...</p>
            )}
            {query && !searchingCreators && !suggestions.length && (
              <p className="px-3 py-2 text-sm text-muted-foreground">No creators match yet</p>
            )}
            {!query && !suggestions.length && (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                Type a name, niche, or city to search
              </p>
            )}
          </div>
          <div>
            <p className="px-3 py-2 text-xs font-bold uppercase text-muted-foreground">Locations</p>
            {placeMatches.map((p) => (
              <button
                key={p.id}
                onMouseDown={() => go({ location: p.id })}
                className="flex w-full items-center gap-2 rounded-md p-2 text-left text-sm hover:bg-secondary"
              >
                <MapPin className="size-4 shrink-0 text-brand" />
                <span className="truncate">{placeLabel(p)}</span>
              </button>
            ))}
            {!placeMatches.length && (
              <p className="px-3 py-2 text-xs text-muted-foreground">No matching locations</p>
            )}
            <p className="px-3 pb-1 pt-3 text-xs font-bold uppercase text-muted-foreground">
              Categories
            </p>
            <div className="flex flex-wrap gap-2 px-2">
              {catMatches.map((c) => (
                <button
                  key={c.name}
                  onMouseDown={() => go({ category: c.name })}
                  className="rounded-full bg-secondary px-3 py-1 text-xs hover:bg-brand-soft hover:text-brand"
                >
                  {c.name}
                </button>
              ))}
              {!catMatches.length && (
                <span className="px-1 text-xs text-muted-foreground">No matching categories</span>
              )}
            </div>
            {!query && recent.length > 0 && (
              <>
                <p className="px-3 pb-1 pt-3 text-xs font-bold uppercase text-muted-foreground">
                  Recent searches
                </p>
                <div className="flex flex-wrap gap-2 px-2">
                  {recent.map((r) => (
                    <button
                      key={r}
                      onMouseDown={() => go({ q: r })}
                      className="flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs"
                    >
                      <Clock3 className="size-3" />
                      {r}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Global location search — countries, regions, districts, cities and areas with live backend taxonomy autocomplete. */
export function LocationSearch({
  value,
  onChange,
  onSelectPlace,
  locations: externalLocations,
  placeholder = "Search any city or country",
  inputId,
}: {
  value: string;
  onChange: (id: string) => void;
  onSelectPlace?: (place: Place | null) => void;
  locations?: Place[];
  placeholder?: string;
  inputId?: string;
}) {
  const [placeList, setPlaceList] = useState<Place[]>(externalLocations ?? []);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const listboxId = useId();

  useEffect(() => {
    if (externalLocations && externalLocations.length > 0 && !text.trim()) {
      setPlaceList(externalLocations);
    }
  }, [externalLocations, text]);

  const selected =
    (selectedPlace &&
    (selectedPlace.id === value || selectedPlace.city.toLowerCase() === value.toLowerCase())
      ? selectedPlace
      : undefined) ||
    placeList.find((p) => p.id === value || p.city.toLowerCase() === value.toLowerCase()) ||
    externalLocations?.find((p) => p.id === value || p.city.toLowerCase() === value.toLowerCase());

  useEffect(() => {
    let active = true;
    const trimmed = text.trim();
    if (!trimmed) {
      if (externalLocations && externalLocations.length > 0) {
        setPlaceList(externalLocations);
        return;
      }
      setLoading(true);
      getMarketplaceLocations()
        .then((res) => {
          if (active) setPlaceList(res || []);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    setLoading(true);
    const timer = setTimeout(() => {
      getMarketplaceLocations(trimmed)
        .then((res) => {
          if (active) setPlaceList(res || []);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [text, externalLocations]);

  const matches = placeList
    .filter(
      (p) =>
        placeLabel(p).toLowerCase().includes(text.toLowerCase()) ||
        (p.district ?? "").toLowerCase().includes(text.toLowerCase()),
    )
    .slice(0, 8);

  const selectOption = (p: Place) => {
    setSelectedPlace(p);
    onSelectPlace?.(p);
    onChange(p.id);
    setOpen(false);
    setActiveIndex(-1);
  };

  return (
    <div className="relative">
      <div className="field flex items-center gap-2">
        <MapPin className="size-4 shrink-0 text-brand" />
        <input
          id={inputId}
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && activeIndex >= 0 && matches[activeIndex]
              ? `${listboxId}-opt-${matches[activeIndex].id}`
              : undefined
          }
          className="w-full min-w-0 bg-transparent outline-none"
          value={open ? text : selected ? placeLabel(selected) : text}
          onFocus={() => {
            setOpen(true);
            setActiveIndex(-1);
            setText("");
          }}
          onBlur={() => setTimeout(() => setOpen(false), 200)}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={(e) => {
            if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
              setOpen(true);
              return;
            }
            if (!open) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((prev) => (matches.length ? (prev + 1) % matches.length : -1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((prev) =>
                matches.length ? (prev <= 0 ? matches.length - 1 : prev - 1) : -1,
              );
            } else if (e.key === "Enter" && activeIndex >= 0 && matches[activeIndex]) {
              e.preventDefault();
              selectOption(matches[activeIndex]);
            } else if (e.key === "Escape") {
              e.preventDefault();
              setOpen(false);
              setActiveIndex(-1);
            }
          }}
          placeholder={placeholder}
          aria-label="Search location"
        />
        {(selected || value) && (
          <button
            type="button"
            onClick={() => {
              setSelectedPlace(null);
              onSelectPlace?.(null);
              onChange("");
            }}
            className="grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-muted-foreground hover:bg-secondary hover:text-brand"
            aria-label="Clear location"
          >
            ✕
          </button>
        )}
      </div>
      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Matching locations"
          className="absolute inset-x-0 top-[calc(100%+4px)] z-[1100] max-h-64 overflow-y-auto rounded-lg border border-border bg-background p-1 shadow-elevated"
        >
          {matches.map((p, idx) => (
            <button
              key={p.id}
              id={`${listboxId}-opt-${p.id}`}
              type="button"
              role="option"
              aria-selected={idx === activeIndex}
              onMouseDown={() => selectOption(p)}
              className={cn(
                "block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-secondary",
                idx === activeIndex && "bg-secondary",
              )}
            >
              <strong className="block">{p.city}</strong>
              <small className="text-muted-foreground">
                {[p.district, p.region, p.country]
                  .filter((x, i, a) => x && a.indexOf(x) === i && x !== p.city)
                  .join(" · ")}
              </small>
            </button>
          ))}
          {!matches.length && (
            <p className="px-3 py-2 text-sm text-muted-foreground">
              {loading ? "Searching locations..." : "No matching locations found"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export type DiscoverSearch = {
  q: string;
  category: string;
  location: string;
  country: string;
  platform: string;
  radius: number;
  sort: string;
  view: "list" | "map" | "split";
};
export const emptyDiscover: DiscoverSearch = {
  q: "",
  category: "",
  location: "",
  country: "",
  platform: "",
  radius: 0,
  sort: "relevance",
  view: "list",
};

export function SectionHeading({
  eyebrow,
  title,
  copy,
  action,
}: {
  eyebrow?: string;
  title: string;
  copy?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="font-display text-3xl font-extrabold tracking-normal sm:text-4xl">
          {title}
        </h2>
        {copy && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            {copy}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CampaignCard({ campaign }: { campaign: Campaign }) {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <>
      <article className="rounded-lg border border-border bg-card p-5 transition hover:-translate-y-1 hover:shadow-elevated flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-4">
            <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
              <BriefcaseBusiness />
            </div>
            <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-bold text-success">
              Open
            </span>
          </div>
          <p className="mt-5 text-xs font-bold uppercase text-brand">
            {campaign.business} · {campaign.category}
          </p>
          <h3 className="mt-1 font-display text-xl font-bold">{campaign.title}</h3>
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
            {campaign.description}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
            <span className="flex min-w-0 items-center gap-2">
              <MapPin className="size-4 shrink-0" />
              <span className="truncate">{campaignLocation(campaign)}</span>
            </span>
            <span className="flex min-w-0 items-center gap-2">
              <CircleDollarSign className="size-4 shrink-0" />
              <span className="truncate">{campaignBudget(campaign)}</span>
            </span>
            <span className="flex min-w-0 items-center gap-2">
              <Film className="size-4 shrink-0" />
              <span className="truncate">{campaign.deliverables}</span>
            </span>
            <span className="flex min-w-0 items-center gap-2">
              <Clock3 className="size-4 shrink-0" />
              <span className="truncate">{campaign.deadline}</span>
            </span>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <Users className="size-4" />
            {campaign.creators} creators needed
          </span>
          <Button size="sm" variant="outline" onClick={() => setDialogOpen(true)}>
            View Campaign
          </Button>
        </div>
      </article>

      <CampaignDetailDialog campaign={campaign} open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
}

export type Filters = {
  languages: string[];
  platforms: string[];
  minFollowers: number;
  minEngagement: number;
  maxPriceUSD: number;
  available: boolean;
  verified: boolean;
  remote: boolean;
};
export const emptyFilters: Filters = {
  languages: [],
  platforms: [],
  minFollowers: 0,
  minEngagement: 0,
  maxPriceUSD: 0,
  available: false,
  verified: false,
  remote: false,
};
const toggle = (list: string[], v: string) =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
export function FilterPanel({
  search,
  setSearch,
  filters,
  setFilters,
  locations: externalLocations,
  selectedPlace: externalSelectedPlace,
  onSelectPlace,
}: {
  search: DiscoverSearch;
  setSearch: (p: Partial<DiscoverSearch>) => void;
  filters: Filters;
  setFilters: (f: Filters) => void;
  locations?: Place[];
  selectedPlace?: Place | null;
  onSelectPlace?: (place: Place | null) => void;
}) {
  const filterId = useId();
  const [localLocations, setLocalLocations] = useState<Place[]>([]);
  const [categoryList, setCategoryList] = useState<Category[]>([]);

  useEffect(() => {
    let active = true;
    getMarketplaceCategories()
      .then((cats) => {
        if (active && cats) setCategoryList(cats);
      })
      .catch(() => {});
    if (!externalLocations) {
      getMarketplaceLocations()
        .then((locs) => {
          if (active && locs) setLocalLocations(locs);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [externalLocations]);

  const activeLocations = externalLocations ?? localLocations;
  const place: Place | undefined =
    (externalSelectedPlace &&
    (externalSelectedPlace.id === search.location ||
      externalSelectedPlace.city.toLowerCase() === search.location.toLowerCase())
      ? externalSelectedPlace
      : undefined) ||
    activeLocations.find(
      (p) => p.id === search.location || p.city.toLowerCase() === search.location.toLowerCase(),
    );
  const canUseRadius = Boolean(place && place.lat != null && place.lng != null);

  const countryOptions = useMemo(() => {
    const seen = new Map<string, string>();
    activeLocations.forEach((p) => {
      const code = p.countryCode || p.country;
      const name = p.country || p.countryCode;
      if (code && name && !seen.has(code)) {
        seen.set(code, name);
      }
    });
    return Array.from(seen.entries())
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [activeLocations]);

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor={`${filterId}-location`} className="filter-label">
          Location
        </label>
        <LocationSearch
          inputId={`${filterId}-location`}
          value={search.location}
          locations={activeLocations}
          {...(onSelectPlace ? { onSelectPlace } : {})}
          onChange={(id) => setSearch({ location: id, radius: id ? search.radius : 0 })}
        />
      </div>
      <div>
        <label htmlFor={`${filterId}-radius`} className="filter-label">
          Radius {search.radius ? `· ${search.radius} km` : "· exact city"}
        </label>
        <input
          id={`${filterId}-radius`}
          type="range"
          min={0}
          max={500}
          step={25}
          value={search.radius}
          disabled={!canUseRadius}
          onChange={(e) => setSearch({ radius: +e.target.value })}
          className="w-full accent-brand disabled:opacity-40"
          aria-label="Radius in kilometres"
        />
        {!search.location ? (
          <p className="text-xs text-muted-foreground">Pick a location to search by radius</p>
        ) : !canUseRadius ? (
          <p className="text-xs text-muted-foreground">Coordinates unavailable for radius search</p>
        ) : null}
      </div>
      <div>
        <label htmlFor={`${filterId}-country`} className="filter-label">
          Country
        </label>
        <select
          id={`${filterId}-country`}
          className="field"
          value={search.country}
          onChange={(e) => setSearch({ country: e.target.value })}
        >
          <option value="">All countries</option>
          {countryOptions.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${filterId}-category`} className="filter-label">
          Category
        </label>
        <select
          id={`${filterId}-category`}
          className="field"
          value={search.category}
          onChange={(e) => setSearch({ category: e.target.value })}
        >
          <option value="">All categories</option>
          {categoryList.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <p className="filter-label">Social platform</p>
        <div className="flex flex-wrap gap-2">
          {platforms.map((x) => {
            const active = filters.platforms.includes(x);
            return (
              <button
                key={x}
                type="button"
                aria-pressed={active}
                data-active={active}
                onClick={() => setFilters({ ...filters, platforms: toggle(filters.platforms, x) })}
                className="filter-chip"
              >
                {x}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="filter-label">Language</p>
        <div className="flex flex-wrap gap-2">
          {languages.map((x) => {
            const active = filters.languages.includes(x);
            return (
              <button
                key={x}
                type="button"
                aria-pressed={active}
                data-active={active}
                onClick={() => setFilters({ ...filters, languages: toggle(filters.languages, x) })}
                className="filter-chip"
              >
                {x}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <label htmlFor={`${filterId}-followers`} className="filter-label">
          Min followers · {filters.minFollowers ? `${filters.minFollowers}K+` : "Any"}
        </label>
        <input
          id={`${filterId}-followers`}
          type="range"
          className="w-full accent-brand"
          min={0}
          max={800}
          step={50}
          value={filters.minFollowers}
          onChange={(e) => setFilters({ ...filters, minFollowers: +e.target.value })}
          aria-label="Minimum followers"
        />
      </div>
      <div>
        <label htmlFor={`${filterId}-engagement`} className="filter-label">
          Min engagement · {filters.minEngagement ? `${filters.minEngagement}%+` : "Any"}
        </label>
        <input
          id={`${filterId}-engagement`}
          type="range"
          className="w-full accent-brand"
          min={0}
          max={10}
          step={1}
          value={filters.minEngagement}
          onChange={(e) => setFilters({ ...filters, minEngagement: +e.target.value })}
          aria-label="Minimum engagement"
        />
      </div>
      <div>
        <label htmlFor={`${filterId}-price`} className="filter-label">
          Starting price
        </label>
        <select
          id={`${filterId}-price`}
          className="field"
          value={filters.maxPriceUSD}
          onChange={(e) => setFilters({ ...filters, maxPriceUSD: +e.target.value })}
        >
          <option value={0}>Any budget</option>
          <option value={100}>Up to ~$100</option>
          <option value={500}>Up to ~$500</option>
          <option value={1500}>Up to ~$1,500</option>
        </select>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Filter by creator starting package rate
        </p>
      </div>
      <div className="space-y-3 border-t border-border pt-5 text-sm font-semibold">
        {(
          [
            ["available", "Available now"],
            ["remote", "Remote collaborations"],
            ["verified", "Verified creators"],
          ] as const
        ).map(([k, l]) => (
          <label key={k} className="flex min-h-9 cursor-pointer items-center justify-between py-1">
            {l}
            <input
              type="checkbox"
              checked={filters[k]}
              onChange={(e) => setFilters({ ...filters, [k]: e.target.checked })}
              className="size-4 accent-brand"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  title = "No creators found",
  description = "Try widening your filters, increasing the radius or searching another location.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
} = {}) {
  return (
    <div className="grid min-h-80 place-items-center rounded-lg border border-dashed border-border bg-secondary/40 p-8 text-center">
      <div>
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-background text-muted-foreground">
          <Search />
        </div>
        <h3 className="mt-4 font-display text-xl font-bold">{title}</h3>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        {action && <div className="mt-5 flex justify-center">{action}</div>}
      </div>
    </div>
  );
}
export function LoadingSkeleton({
  count = 3,
  variant = "creator",
}: {
  count?: number;
  variant?: "creator" | "category" | "campaign";
} = {}) {
  const items = Array.from({ length: count }, (_, idx) => idx);
  if (variant === "category") {
    return (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((x) => (
          <div
            key={x}
            className="flex min-h-52 flex-col justify-between rounded-lg border border-border p-6"
          >
            <div className="size-11 animate-pulse rounded-lg bg-muted" />
            <div className="space-y-2.5 pt-8">
              <div className="h-6 w-2/3 animate-pulse rounded bg-muted" />
              <div className="h-4 w-full animate-pulse rounded bg-muted" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (variant === "campaign") {
    return (
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map((x) => (
          <div key={x} className="space-y-4 rounded-lg border border-border p-5">
            <div className="flex items-center justify-between">
              <div className="size-11 animate-pulse rounded-lg bg-muted" />
              <div className="h-6 w-16 animate-pulse rounded-full bg-muted" />
            </div>
            <div className="space-y-2">
              <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
              <div className="h-5 w-4/5 animate-pulse rounded bg-muted" />
              <div className="h-10 w-full animate-pulse rounded bg-muted" />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="h-4 animate-pulse rounded bg-muted" />
              <div className="h-4 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((x) => (
        <div key={x} className="overflow-hidden rounded-lg border border-border">
          <div className="aspect-[4/4.5] animate-pulse bg-muted" />
          <div className="space-y-3 p-4">
            <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-10 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message = "We could not reach the server. Please check your connection and try again.",
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="grid min-h-80 place-items-center rounded-lg border border-destructive/20 bg-destructive/5 p-8 text-center"
      role="alert"
    >
      <div>
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="size-6" />
        </div>
        <h3 className="mt-4 font-display text-xl font-bold">{title}</h3>
        <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">{message}</p>
        {onRetry && (
          <Button onClick={onRetry} variant="outline" className="mt-5">
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}

export { Grid2X2, List, SlidersHorizontal, Share2, Copy, Send, Heart };
export { Map as MapIcon, Columns2 } from "lucide-react";
