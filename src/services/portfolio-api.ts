import { ApiError, apiRequest } from "@/lib/api-client";

export interface PublicPortfolioSocialAccount {
  platform: string;
  username: string;
  profile_url: string;
  followers_count: number;
  engagement_rate: number;
  is_verified: boolean;
}

export interface PublicPortfolioWorkItem {
  title: string;
  description: string;
  media_type: string;
  media_url: string;
  brand_name: string;
  format_tag: string;
}

export interface PublicPortfolioServiceItem {
  name: string;
  description: string;
  price: number | null;
  currency: string;
  delivery_time_days: number;
}

export interface PublicPortfolioTestimonial {
  author?: string;
  role?: string;
  company?: string;
  quote?: string;
  text?: string;
}

export interface PublicPortfolioData {
  slug: string;
  subdomain: string;
  public_url: string;
  title: string;
  tagline: string;
  external_url: string;
  published_at: string | null;
  creator: {
    name: string;
    handle: string;
    verified: boolean;
    available: boolean;
    travel_available: boolean;
    remote_available: boolean;
    avatar: string;
    cover: string;
    bio: string;
    about: string;
    currency: string;
    city: string;
    country: string;
    categories: string[];
    languages: string[];
    followers: number;
    followers_label: string;
    engagement_rate: number;
    social_accounts: PublicPortfolioSocialAccount[];
    portfolio: PublicPortfolioWorkItem[];
    services: PublicPortfolioServiceItem[];
    collaborations: string[];
    testimonials: PublicPortfolioTestimonial[];
  };
}

export async function resolvePublicPortfolio(params: {
  slug?: string;
  domain?: string;
}): Promise<PublicPortfolioData | null> {
  const qs = new URLSearchParams();
  if (params.slug) {
    qs.set("slug", params.slug);
  } else if (params.domain) {
    qs.set("domain", params.domain);
  } else {
    return null;
  }

  try {
    return await apiRequest<PublicPortfolioData>(`/public/portfolios/resolve/?${qs.toString()}`, {
      skipAuthRefresh: true,
      timeoutMs: 8000,
    });
  } catch (err: unknown) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function trackPublicPortfolioView(slug: string): Promise<void> {
  if (typeof window === "undefined" || !slug) return;
  const sessionKey = `ic_portfolio_viewed_${slug.toLowerCase()}`;
  try {
    if (window.sessionStorage.getItem(sessionKey)) {
      return;
    }
    window.sessionStorage.setItem(sessionKey, "1");
    await apiRequest<{ counted: boolean }>("/public/portfolios/track-view/", {
      method: "POST",
      skipAuthRefresh: true,
      timeoutMs: 5000,
      body: JSON.stringify({ slug }),
    });
  } catch {
    // Approximate tracking failures must never block or disrupt portfolio rendering
  }
}
