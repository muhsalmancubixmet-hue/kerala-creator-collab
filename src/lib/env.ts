/**
 * Environment configuration helpers for Public Marketplace.
 * Resolves URLs from Vite `import.meta.env` (and Node `process.env` during SSR/tests)
 * without hardcoding local development hostnames or ports.
 */

function readEnv(...keys: string[]): string {
  const procEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env;

  for (const key of keys) {
    const viteVal =
      typeof import.meta !== "undefined"
        ? (import.meta.env?.[key] as string | undefined)
        : undefined;
    if (viteVal && viteVal.trim()) {
      return viteVal.trim();
    }
    const nodeVal = procEnv?.[key];
    if (nodeVal && nodeVal.trim()) {
      return nodeVal.trim();
    }
  }
  return "";
}

export function normalizeUrl(url: string, fallback = ""): string {
  const target = url.trim() || fallback;
  return target.replace(/\/+$/, "");
}

export function getApiBaseUrl(): string {
  const raw = readEnv("VITE_API_URL", "VITE_API_BASE_URL");
  const base = normalizeUrl(raw, "/api/v1");
  if (!base.endsWith("/api/v1")) {
    return `${base}/api/v1`;
  }
  return base;
}

export function getCreatorHubUrl(): string {
  return normalizeUrl(readEnv("VITE_CREATOR_HUB_URL"));
}

export function getBusinessHubUrl(): string {
  return normalizeUrl(readEnv("VITE_BUSINESS_URL", "VITE_BUSINESS_HUB_URL"));
}

export function getSiteUrl(): string {
  const configured = normalizeUrl(readEnv("VITE_SITE_URL", "VITE_MARKETPLACE_URL"));
  if (configured) return configured;
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, "");
  }
  return "";
}
