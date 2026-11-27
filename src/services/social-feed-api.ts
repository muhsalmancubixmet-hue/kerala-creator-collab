/**
 * Public Explore & Showcase Feed API Service (kerala-creator-collab)
 * -------------------------------------------------------------------
 * Fetches public Reels, Videos, Images, and accepted Creator x Business Collab posts
 * from Django `/api/v1/public/*` with in-memory session bookmarks (no localStorage).
 */

import { apiRequest } from "@/lib/api-client";

export type PostType = "IMAGE" | "VIDEO" | "REEL" | "CAROUSEL";

export interface ExternalPlatformLink {
  platform: string;
  label?: string;
  url: string;
}

export interface PublicActorCard {
  user_id: string;
  profile_id: string;
  role: "CREATOR" | "BUSINESS";
  handle: string;
  display_name: string;
  avatar_url: string;
  verified: boolean;
  profile_path: string;
}

export interface PublicMediaSlide {
  id: string;
  media_type: "IMAGE" | "VIDEO";
  media_url: string;
  thumbnail_url: string;
  aspect_ratio: string;
  file_size_bytes: number;
  duration_seconds: number | null;
  order: number;
}

export interface PublicSocialPost {
  id: string;
  post_type: PostType;
  caption: string;
  hashtags: string[];
  external_links: ExternalPlatformLink[];
  is_public: boolean;
  is_featured: boolean;
  moderation_status: string;
  saves_count: number;
  views_count: number;
  shares_count: number;
  is_saved: boolean;
  location_name: string;
  linked_campaign: string | null;
  linked_campaign_title: string;
  author: PublicActorCard;
  media_items: PublicMediaSlide[];
  accepted_collaborators: PublicActorCard[];
  mentions: PublicActorCard[];
  created_at: string;
  updated_at: string;
}

export interface PaginatedFeedResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: PublicSocialPost[];
}

export interface PublicBusinessShowcaseResponse extends PaginatedFeedResponse {
  business: {
    id: string;
    company_name: string;
    handle: string;
    business_type: string;
    about: string;
    logo_url: string;
    city: string;
    verified: boolean;
  };
}

// In-memory bookmark store for unauthenticated marketplace visitors (resets on reload)
const SESSION_SAVED_POSTS = new Map<string, PublicSocialPost>();

export function isSessionPostSaved(postId: string): boolean {
  return SESSION_SAVED_POSTS.has(postId);
}

export function toggleSessionPostSave(post: PublicSocialPost): boolean {
  if (SESSION_SAVED_POSTS.has(post.id)) {
    SESSION_SAVED_POSTS.delete(post.id);
    return false;
  }
  SESSION_SAVED_POSTS.set(post.id, post);
  return true;
}

export function getSessionSavedPosts(): PublicSocialPost[] {
  return Array.from(SESSION_SAVED_POSTS.values());
}

export async function getPublicFeed(params?: {
  type?: string;
  collab_only?: boolean;
  city?: string;
  tag?: string;
  q?: string;
  sort?: "recent" | "trending";
  page?: number;
}): Promise<PaginatedFeedResponse> {
  const qs = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== false) {
        qs.set(k, String(v));
      }
    });
  }
  const suffix = qs.toString();
  return apiRequest<PaginatedFeedResponse>(`/public/feed/${suffix ? `?${suffix}` : ""}`, {
    timeoutMs: 8000,
  });
}

export async function getPublicPostDetail(postId: string): Promise<PublicSocialPost | null> {
  try {
    return await apiRequest<PublicSocialPost>(`/public/posts/${postId}/`, { timeoutMs: 8000 });
  } catch {
    return null;
  }
}

export async function getPublicCreatorPosts(
  slug: string,
  page = 1,
): Promise<PaginatedFeedResponse> {
  const clean = slug.replace(/^@/, "").toLowerCase();
  return apiRequest<PaginatedFeedResponse>(`/public/creators/${clean}/posts/?page=${page}`, {
    timeoutMs: 8000,
  });
}

export async function getPublicBusinessShowcase(
  slug: string,
  page = 1,
): Promise<PublicBusinessShowcaseResponse | null> {
  const clean = slug.replace(/^@/, "").toLowerCase();
  try {
    return await apiRequest<PublicBusinessShowcaseResponse>(
      `/public/businesses/${clean}/?page=${page}`,
      { timeoutMs: 8000 },
    );
  } catch {
    return null;
  }
}

export async function trackPublicPostMetric(
  postId: string,
  action: "view" | "share",
): Promise<{ post_id: string; views_count: number; shares_count: number } | null> {
  try {
    return await apiRequest<{ post_id: string; views_count: number; shares_count: number }>(
      `/public/posts/${postId}/track/`,
      {
        method: "POST",
        body: JSON.stringify({ action }),
        timeoutMs: 4000,
      },
    );
  } catch {
    return null;
  }
}

export function formatPublicTimestamp(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  let relative = "Just now";
  if (diffSec >= 86400) relative = `${Math.floor(diffSec / 86400)}d ago`;
  else if (diffSec >= 3600) relative = `${Math.floor(diffSec / 3600)}h ago`;
  else if (diffSec >= 60) relative = `${Math.floor(diffSec / 60)}m ago`;
  const formatted = date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  return `${relative} · ${formatted}`;
}
