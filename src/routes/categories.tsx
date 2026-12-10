import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Camera,
  Dumbbell,
  Gamepad2,
  GraduationCap,
  Heart,
  Laptop,
  Laugh,
  MapPin,
  Plane,
  Shirt,
  Sparkles,
  Utensils,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  ErrorState,
  Layout,
  LoadingSkeleton,
  SectionHeading,
  pageMeta,
  emptyDiscover,
} from "@/components/marketplace";
import type { Category } from "@/types/marketplace";
import { getMarketplaceCategories } from "@/services/marketplace-api";

const icons = [
  Utensils,
  Plane,
  Shirt,
  Sparkles,
  Heart,
  Dumbbell,
  Laptop,
  Gamepad2,
  GraduationCap,
  Camera,
  Laugh,
  Sparkles,
  Heart,
  Laptop,
  MapPin,
];

export const Route = createFileRoute("/categories")({
  head: () =>
    pageMeta(
      "Browse Creator Categories — Influencers.com",
      "Explore influencers across food, travel, fashion, beauty, technology, comedy and more.",
    ),
  component: Categories,
});

function Categories() {
  const [catList, setCatList] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = () => {
    let active = true;
    setLoading(true);
    setError(null);
    getMarketplaceCategories()
      .then((cats) => {
        if (active && cats) {
          setCatList(cats);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load categories.";
        setError(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  };

  useEffect(() => {
    return loadCategories();
  }, []);

  return (
    <Layout>
      <section className="page-shell py-14">
        <div className="max-w-3xl">
          <p className="eyebrow">Explore every niche</p>
          <h1 className="font-display text-3xl font-extrabold sm:text-5xl lg:text-6xl">
            Find the voice your story needs.
          </h1>
          <p className="mt-5 text-lg leading-8 text-muted-foreground">
            Browse our creator community by craft, audience and cultural point of view.
          </p>
        </div>
        {loading ? (
          <div className="mt-12">
            <LoadingSkeleton variant="category" count={6} />
          </div>
        ) : error ? (
          <div className="mt-12">
            <ErrorState message={error} onRetry={loadCategories} />
          </div>
        ) : catList.length === 0 ? (
          <div className="mt-12">
            <EmptyState
              title="No categories found"
              description="Check back soon or browse our full creator directory directly."
              action={
                <Button variant="outline" asChild>
                  <Link to="/discover" search={emptyDiscover}>
                    Explore all creators
                  </Link>
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {catList.map((c, i) => {
              const Icon = icons[i % icons.length] ?? Sparkles;
              const countDisplay = typeof c.creator_count === "number" ? c.creator_count : 0;
              const isDarkCard = i === 0 || i === 4 || i === 10;
              return (
                <Link
                  key={c.name}
                  to="/discover"
                  search={{ ...emptyDiscover, category: c.name }}
                  className={`group flex min-h-52 flex-col justify-between gap-6 overflow-hidden rounded-lg border border-border p-6 transition hover:-translate-y-1 hover:shadow-elevated ${
                    isDarkCard ? "bg-ink text-white" : "bg-card"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span
                      className={`grid size-12 place-items-center rounded-lg ${
                        isDarkCard ? "bg-white/10 text-white" : "bg-brand-soft text-brand"
                      }`}
                    >
                      <Icon />
                    </span>
                    <ArrowUpRight className="transition group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                  <div>
                    <h2 className="break-words font-display text-2xl font-bold">{c.name}</h2>
                    <p
                      className={`mt-1 text-sm ${
                        isDarkCard ? "text-white/70" : "text-muted-foreground"
                      }`}
                    >
                      {countDisplay} {countDisplay === 1 ? "creator" : "creators"}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
      <section className="bg-secondary/60 py-20">
        <div className="page-shell">
          <SectionHeading
            eyebrow="Not sure where to start?"
            title="Tell us what you're making."
            copy="Search by your campaign idea and discover creators with the right audience, format and location."
          />
          <Button asChild>
            <Link to="/discover" search={emptyDiscover}>
              Explore all creators
            </Link>
          </Button>
        </div>
      </section>
    </Layout>
  );
}
