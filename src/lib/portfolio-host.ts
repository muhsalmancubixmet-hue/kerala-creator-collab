const RESERVED_SUBDOMAINS = new Set([
  "www",
  "api",
  "app",
  "admin",
  "mail",
  "smtp",
  "imap",
  "ftp",
  "creator",
  "creators",
  "business",
  "businesses",
  "brand",
  "brands",
  "static",
  "media",
  "assets",
  "cdn",
  "img",
  "images",
  "files",
  "support",
  "help",
  "blog",
  "docs",
  "status",
  "billing",
  "auth",
  "login",
  "signup",
  "sso",
  "oauth",
  "localhost",
  "influencers",
  "site",
  "sites",
  "portal",
  "dashboard",
  "webhooks",
  "ws",
]);

const SUBDOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export type HostResolution =
  | { mode: "marketplace" }
  | { mode: "subdomain"; slug: string; host: string };

export function getConfiguredPublicDomain(): string {
  const envDomain =
    typeof import.meta !== "undefined"
      ? (import.meta.env?.["VITE_PUBLIC_DOMAIN"] as string | undefined)
      : undefined;
  return (envDomain?.trim().toLowerCase() || "influencers.com").replace(/^\.+|\.+$/g, "");
}

export function resolvePortfolioHost(
  rawHost: string | null | undefined,
  publicDomain: string = getConfiguredPublicDomain(),
): HostResolution {
  const cleanHost = (rawHost || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    ?.split(":")[0]
    ?.replace(/\.+$/, "");

  if (!cleanHost) {
    return { mode: "marketplace" };
  }

  const normalizedRoot = publicDomain.trim().toLowerCase().replace(/\.+$/, "");
  if (
    cleanHost === "localhost" ||
    cleanHost === "127.0.0.1" ||
    cleanHost === "[::1]" ||
    cleanHost === normalizedRoot ||
    cleanHost === `www.${normalizedRoot}` ||
    cleanHost.endsWith(".vercel.app")
  ) {
    return { mode: "marketplace" };
  }

  for (const suffix of [`.${normalizedRoot}`, ".localhost"]) {
    if (cleanHost.endsWith(suffix)) {
      const candidate = cleanHost.slice(0, -suffix.length);
      if (
        candidate &&
        !candidate.includes(".") &&
        SUBDOMAIN_REGEX.test(candidate) &&
        !RESERVED_SUBDOMAINS.has(candidate)
      ) {
        return { mode: "subdomain", slug: candidate, host: cleanHost };
      }
      return { mode: "marketplace" };
    }
  }

  return { mode: "marketplace" };
}
