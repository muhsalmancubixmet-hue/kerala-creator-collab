/**
 * Master API client for Influencers.com Marketplace.
 * Automatically attaches Bearer JWT when authenticated on Port 8082 and transparently
 * refreshes expired access tokens using the stored refresh token.
 */
const resolveApiBase = (): string => {
  let base =
    (typeof import.meta !== "undefined" && (import.meta.env?.["VITE_API_BASE_URL"] as string)) ||
    "http://127.0.0.1:8000/api/v1";
  base = base.trim().replace(/\/+$/, "");
  if (!base.endsWith("/api/v1")) {
    base = `${base}/api/v1`;
  }
  return base;
};

export const API_BASE_URL = resolveApiBase();
export const MARKETPLACE_ACCESS_KEY = "marketplace_access_token";
export const MARKETPLACE_REFRESH_KEY = "marketplace_refresh_token";
export const AUTH_CHANGED_EVENT = "ic-marketplace-auth-changed";

export function getMarketplaceToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(MARKETPLACE_ACCESS_KEY);
  } catch {
    return null;
  }
}

export function setMarketplaceTokens(access: string, refresh?: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(MARKETPLACE_ACCESS_KEY, access);
    if (refresh) {
      localStorage.setItem(MARKETPLACE_REFRESH_KEY, refresh);
    }
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearMarketplaceTokens(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(MARKETPLACE_ACCESS_KEY);
    localStorage.removeItem(MARKETPLACE_REFRESH_KEY);
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  } catch {
    // Ignore
  }
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export interface ApiRequestOptions extends RequestInit {
  timeoutMs?: number;
  skipAuthRefresh?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshMarketplaceToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  if (refreshPromise) return refreshPromise;

  const refresh = localStorage.getItem(MARKETPLACE_REFRESH_KEY);
  if (!refresh) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ refresh }),
      });
      if (!res.ok) {
        clearMarketplaceTokens();
        return null;
      }
      const data = (await res.json()) as { access?: string; refresh?: string };
      if (data.access) {
        setMarketplaceTokens(data.access, data.refresh);
        return data.access;
      }
      clearMarketplaceTokens();
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  const timeoutMs = options.timeoutMs ?? 6000;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const token = getMarketplaceToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  try {
    let response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers,
    });

    clearTimeout(timeoutId);

    // Attempt transparent JWT refresh once when receiving 401 with an active refresh token
    if (response.status === 401 && !options.skipAuthRefresh && getMarketplaceToken()) {
      const freshAccess = await tryRefreshMarketplaceToken();
      if (freshAccess) {
        response = await fetch(url, {
          ...options,
          headers: { ...headers, Authorization: `Bearer ${freshAccess}` },
        });
      }
    }

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const message =
        errorBody?.detail ||
        errorBody?.message ||
        `Server responded with ${response.status} (${response.statusText})`;
      throw new ApiError(response.status, message, errorBody);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    throw err;
  }
}
