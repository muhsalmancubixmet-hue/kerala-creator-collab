import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, PlusCircle, Search, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  CampaignCard,
  ErrorState,
  Layout,
  LoadingSkeleton,
  pageMeta,
} from "@/components/marketplace";
import { CampaignDetailDialog } from "@/components/campaign-dialog";
import { useMarketplaceAuth } from "@/lib/auth";
import type { Campaign, Category } from "@/types/marketplace";
import {
  getMarketplaceCampaignDetail,
  getMarketplaceCampaigns,
  getMarketplaceCategories,
  getMarketplaceLocations,
} from "@/services/marketplace-api";

export const Route = createFileRoute("/campaigns")({
  head: () =>
    pageMeta(
      "Creator Campaigns — Influencers.com",
      "Discover open influencer campaigns from businesses, brands, events and products.",
    ),
  component: Campaigns,
});

function Campaigns() {
  const { openTargetPortalWithSSO } = useMarketplaceAuth();
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [country, setCountry] = useState("");
  const [sort, setSort] = useState("new");
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [countryOptions, setCountryOptions] = useState<Array<{ code: string; name: string }>>([]);
  const [campaignPool, setCampaignPool] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [sharedCampaign, setSharedCampaign] = useState<Campaign | null>(null);
  const [sharedDialogOpen, setSharedDialogOpen] = useState(false);
  const [sharedLoading, setSharedLoading] = useState(false);

  useEffect(() => {
    getMarketplaceCategories()
      .then((res) => {
        if (res && res.length > 0) setCategoriesList(res);
      })
      .catch(() => {});

    getMarketplaceLocations()
      .then((places) => {
        const seen = new Map<string, string>();
        places.forEach((p) => {
          const code = p.countryCode || p.country;
          const name = p.country || p.countryCode;
          if (code && name && !seen.has(code)) {
            seen.set(code, name);
          }
        });
        setCountryOptions(
          Array.from(seen.entries())
            .map(([code, name]) => ({ code, name }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        );
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const campaignId = new URLSearchParams(window.location.search).get("campaign");
    if (!campaignId) return;
    let active = true;
    setSharedLoading(true);
    getMarketplaceCampaignDetail(campaignId)
      .then((detail) => {
        if (!active) return;
        if (detail) {
          setSharedCampaign(detail);
          setSharedDialogOpen(true);
        } else {
          toast.error("That campaign brief could not be found.");
        }
      })
      .catch(() => {
        if (active) {
          toast.error("Unable to load the linked campaign brief.");
        }
      })
      .finally(() => {
        if (active) setSharedLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    getMarketplaceCampaigns({
      q: q.trim() || undefined,
      category: cat || undefined,
      country: country || undefined,
      sort,
    })
      .then((res) => {
        if (!active) return;
        setCampaignPool(res || []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load campaigns.";
        setError(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [cat, q, country, sort, retryCount]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQ(searchInput.trim());
    setRetryCount((c) => c + 1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setQ("");
    setCat("");
    setCountry("");
  };

  return (
    <Layout>
      <section className="bg-ink py-16 text-white">
        <div className="page-shell">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div className="max-w-3xl">
              <p className="eyebrow flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-brand" /> Open opportunities
              </p>
              <h1 className="font-display text-4xl font-extrabold sm:text-6xl">
                Find campaigns that fit your voice.
              </h1>
              <p className="mt-5 text-white/75">
                Discover briefs from businesses seeking creators for campaigns, launches, events and
                local stories.
              </p>
            </div>
            <div className="shrink-0">
              <Button
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => void openTargetPortalWithSSO("business", "/campaigns/new")}
              >
                <PlusCircle className="mr-2 size-4" /> Post an Opportunity
              </Button>
            </div>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="mt-8 grid max-w-4xl gap-3 rounded-lg bg-background p-3 text-foreground sm:grid-cols-2 md:grid-cols-[1fr_.6fr_.6fr_auto]"
          >
            <div className="flex items-center gap-2 px-2">
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                aria-label="Search campaign opportunities"
                className="w-full min-w-0 bg-transparent text-sm outline-none"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (!e.target.value.trim() && q) {
                    setQ("");
                  }
                }}
                placeholder="Search opportunities"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput("");
                    setQ("");
                  }}
                  className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
            <select
              aria-label="Filter campaigns by category"
              className="field"
              value={cat}
              onChange={(e) => setCat(e.target.value)}
            >
              <option value="">All categories</option>
              {categoriesList.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter campaigns by country or remote"
              className="field"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            >
              <option value="">Anywhere</option>
              <option value="remote">Remote only</option>
              {countryOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
            <Button type="submit">Search</Button>
          </form>
        </div>
      </section>

      <section className="page-shell py-12">
        {sharedLoading && (
          <div className="mb-6 flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-4 py-2.5 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-brand" />
            Loading linked campaign brief...
          </div>
        )}
        <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold">
              {loading ? "Searching opportunities..." : `${campaignPool.length} open campaigns`}
            </h2>
            <p className="text-sm text-muted-foreground">
              Fresh commercial briefs, updated live by registered businesses
            </p>
          </div>
          <select
            aria-label="Sort campaigns"
            className="field w-auto shrink-0"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="new">Newest first</option>
            <option value="budget">Highest budget</option>
          </select>
        </div>

        {loading ? (
          <LoadingSkeleton variant="campaign" count={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => setRetryCount((c) => c + 1)} />
        ) : campaignPool.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-12 text-center text-muted-foreground">
            <h3 className="font-display text-lg font-bold text-foreground">No campaigns found</h3>
            <p className="mt-1 text-sm">
              Try adjusting your search criteria or clear category/country filters.
            </p>
            {(q || cat || country) && (
              <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {campaignPool.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        )}
      </section>

      <CampaignDetailDialog
        campaign={sharedCampaign}
        open={sharedDialogOpen}
        onOpenChange={setSharedDialogOpen}
      />
    </Layout>
  );
}
