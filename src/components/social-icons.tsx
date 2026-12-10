import { useId } from "react";
import { Globe } from "lucide-react";
import type { ExternalPlatformLink } from "@/services/social-feed-api";

export type SocialPlatformKey =
  | "instagram"
  | "youtube"
  | "facebook"
  | "tiktok"
  | "x"
  | "linkedin"
  | "snapchat"
  | "pinterest"
  | "threads"
  | "whatsapp"
  | "website";

/**
 * Resolve normalized platform identity from explicit label or target hostname.
 */
export function resolveSocialPlatform(platform?: string, url?: string): SocialPlatformKey {
  const hay = `${platform || ""} ${url || ""}`.toLowerCase();
  if (hay.includes("instagram") || hay.includes("instagr.am")) return "instagram";
  if (hay.includes("youtube") || hay.includes("youtu.be")) return "youtube";
  if (hay.includes("facebook") || hay.includes("fb.com") || hay.includes("fb.watch"))
    return "facebook";
  if (hay.includes("tiktok")) return "tiktok";
  if (hay.includes("twitter") || /\bx\.com\b/.test(hay) || hay.trim() === "x") return "x";
  if (hay.includes("linkedin")) return "linkedin";
  if (hay.includes("snapchat")) return "snapchat";
  if (hay.includes("pinterest") || hay.includes("pin.it")) return "pinterest";
  if (hay.includes("threads")) return "threads";
  if (hay.includes("whatsapp") || hay.includes("wa.me")) return "whatsapp";
  return "website";
}

const PLATFORM_LABELS: Record<SocialPlatformKey, string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  tiktok: "TikTok",
  x: "X",
  linkedin: "LinkedIn",
  snapchat: "Snapchat",
  pinterest: "Pinterest",
  threads: "Threads",
  whatsapp: "WhatsApp",
  website: "Website",
};

/**
 * Authentic vector brand glyph badge for every supported social channel.
 */
export function SocialPlatformIcon({
  platform,
  url,
  className = "size-7",
}: {
  platform?: string;
  url?: string;
  className?: string;
}) {
  const key = resolveSocialPlatform(platform, url);
  const uid = useId().replace(/:/g, "");
  const igGradId = `ig-grad-${uid}`;

  switch (key) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={igGradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#feda75" />
              <stop offset="25%" stopColor="#fa7e1e" />
              <stop offset="55%" stopColor="#d62976" />
              <stop offset="85%" stopColor="#962fbf" />
              <stop offset="100%" stopColor="#4f5bd5" />
            </linearGradient>
          </defs>
          <rect width="24" height="24" rx="6" fill={`url(#${igGradId})`} />
          <rect
            x="4.5"
            y="4.5"
            width="15"
            height="15"
            rx="4.2"
            fill="none"
            stroke="#fff"
            strokeWidth="1.7"
          />
          <circle cx="12" cy="12" r="3.4" fill="none" stroke="#fff" strokeWidth="1.7" />
          <circle cx="16.4" cy="7.6" r="1" fill="#fff" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#FF0000" />
          <polygon points="10,8 17,12 10,16" fill="#fff" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="12" fill="#1877F2" />
          <path
            d="M15.4 12.8l.4-2.6h-2.5V8.5c0-.7.3-1.4 1.5-1.4h1.1V4.9s-1-.2-2-.2c-2 0-3.3 1.2-3.3 3.4v2H8.4v2.6h2.2V19h2.7v-6.2h2.1z"
            fill="#fff"
          />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#111111" />
          <path
            d="M14.7 6.2c.6 1 1.6 1.7 2.8 1.9v2.2c-1-.1-2-.4-2.8-.9v4.6a4.1 4.1 0 11-3.5-4.1v2.2a1.9 1.9 0 101.3 1.8V6.2h2.2z"
            fill="#25F4EE"
            transform="translate(-0.5 -0.4)"
          />
          <path
            d="M14.7 6.2c.6 1 1.6 1.7 2.8 1.9v2.2c-1-.1-2-.4-2.8-.9v4.6a4.1 4.1 0 11-3.5-4.1v2.2a1.9 1.9 0 101.3 1.8V6.2h2.2z"
            fill="#FE2C55"
            transform="translate(0.5 0.4)"
          />
          <path
            d="M14.7 6.2c.6 1 1.6 1.7 2.8 1.9v2.2c-1-.1-2-.4-2.8-.9v4.6a4.1 4.1 0 11-3.5-4.1v2.2a1.9 1.9 0 101.3 1.8V6.2h2.2z"
            fill="#fff"
          />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#0F1419" />
          <path
            d="M16.9 6h2.1l-4.6 5.2L19.8 18h-4.2l-3.3-4.3L8.5 18H6.4l4.9-5.6L6.2 6h4.3l3 3.9L16.9 6zm-.7 10.7h1.2L9.8 7.2H8.5l7.7 9.5z"
            fill="#fff"
          />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="5" fill="#0A66C2" />
          <path
            d="M8.1 17.5H5.7v-7.6h2.4v7.6zM6.9 8.9a1.4 1.4 0 110-2.8 1.4 1.4 0 010 2.8zm11.4 8.6h-2.4v-3.7c0-.9 0-2-1.2-2s-1.4 1-1.4 1.9v3.8h-2.4v-7.6h2.3v1h.1c.3-.6 1.1-1.2 2.3-1.2 2.4 0 2.7 1.6 2.7 3.7v4.1z"
            fill="#fff"
          />
        </svg>
      );
    case "whatsapp":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="12" fill="#25D366" />
          <path
            d="M12 5.5a6.4 6.4 0 00-5.5 9.7L5.7 18.5l3.4-.9a6.4 6.4 0 102.9-12.1zm3.6 9c-.1.4-.8.7-1.2.8-.4.1-.8.1-2.5-.6-2.1-.9-3.4-3-3.5-3.1-.1-.1-.9-1.2-.9-2.2s.5-1.5.7-1.7c.2-.2.4-.3.6-.3h.4c.1 0 .3 0 .5.4.2.4.6 1.5.7 1.6.1.1.1.3 0 .4-.1.1-.2.2-.3.4-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 1.9 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1.2-.2.6-.7.8-.9.2-.2.3-.2.5-.1.2.1 1.4.7 1.6.8.3.1.4.2.5.3.1.2.1.6-.1.9z"
            fill="#fff"
          />
        </svg>
      );
    case "snapchat":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#FFFC00" />
          <path
            d="M12 6.2c-2.2 0-3.7 1.6-3.7 3.9v1.5c-.4.2-.8.1-1 .1-.3 0-.5.2-.5.4 0 .3.3.5.7.6.6.2.8.4.5.9-.5.9-1.4 1.6-2.4 1.8-.3.1-.5.3-.4.6.1.3.7.6 1.6.8.2.1.3.4.4.7.1.3.4.3.7.3.5 0 1-.2 1.7.3.7.5 1.4.9 2.4.9s1.7-.4 2.4-.9c.7-.5 1.2-.3 1.7-.3.3 0 .6 0 .7-.3.1-.3.2-.6.4-.7.9-.2 1.5-.5 1.6-.8.1-.3-.1-.5-.4-.6-1-.2-1.9-.9-2.4-1.8-.3-.5-.1-.7.5-.9.4-.1.7-.3.7-.6 0-.2-.2-.4-.5-.4-.2 0-.6.1-1-.1v-1.5c0-2.3-1.5-3.9-3.7-3.9z"
            fill="#fff"
            stroke="#111"
            strokeWidth="1.2"
          />
        </svg>
      );
    case "pinterest":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="12" fill="#E60023" />
          <path
            d="M12.2 5.8c-3.5 0-5.4 2.3-5.4 4.8 0 1.2.6 2.6 1.7 3 .2.1.3 0 .4-.2l.3-1c0-.1 0-.2-.1-.3-.4-.4-.6-1.1-.6-1.7 0-1.9 1.4-3.4 3.6-3.4 1.9 0 3.2 1.1 3.2 2.9 0 2-1 3.5-2.3 3.5-.7 0-1.3-.6-1.1-1.3.2-.9.6-1.8.6-2.5 0-.6-.3-1.1-1-1.1-.8 0-1.4.8-1.4 1.8 0 .7.2 1.1.2 1.1l-1 4.1c-.2 1-.1 2.2 0 2.3.1.1.2 0 .3-.1.1-.2.9-1.2 1.2-2.2l.5-1.8c.3.5 1.1 1 2 1 2.6 0 4.5-2.3 4.5-5.3 0-2.7-2.2-4.6-5.6-4.6z"
            fill="#fff"
          />
        </svg>
      );
    case "threads":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#101010" />
          <path
            d="M15.4 11.4c-.2-1.8-1.3-2.9-3.1-2.9-1.2 0-2.2.5-2.8 1.5l1.3.8c.4-.6 1-.9 1.6-.9.9 0 1.4.4 1.6 1.2-.6-.1-1.3-.2-2-.1-1.9.1-3.1 1.1-3.1 2.6 0 1.4 1.1 2.4 2.7 2.4 1.3 0 2.2-.5 2.7-1.4.2.5.4.8.7 1.1l1.2-.9c-.4-.4-.7-1-.8-1.9.1-.5.1-1 .0-1.5zm-3.5 3.2c-.8 0-1.4-.4-1.4-1 0-.7.6-1.1 1.7-1.2.6 0 1.2.1 1.7.2-.2 1.2-.9 2-2 2z"
            fill="#fff"
          />
        </svg>
      );
    default:
      return (
        <span
          className={`inline-grid place-items-center rounded-md bg-brand/15 text-brand ${className}`}
          aria-hidden="true"
        >
          <Globe className="size-4" />
        </span>
      );
  }
}

/**
 * Icon-driven external social links strip displaying dedicated branded icons per platform URL.
 */
export function SocialPlatformLinks({
  links,
  variant = "desktop",
}: {
  links: ExternalPlatformLink[];
  variant?: "desktop" | "mobile-rail";
}) {
  if (!links || links.length === 0) return null;

  if (variant === "mobile-rail") {
    return (
      <div className="flex flex-col items-center gap-2">
        {links.map((lnk, idx) => {
          const key = resolveSocialPlatform(lnk.platform, lnk.url);
          const friendly = lnk.label || PLATFORM_LABELS[key] || lnk.platform;
          return (
            <a
              key={idx}
              href={lnk.url}
              target="_blank"
              rel="noreferrer"
              title={`${PLATFORM_LABELS[key]}: ${friendly}`}
              aria-label={`Open ${friendly} on ${PLATFORM_LABELS[key]}`}
              className="grid size-10 place-items-center rounded-full bg-black/55 p-1.5 ring-1 ring-white/25 backdrop-blur-md transition hover:scale-105"
            >
              <SocialPlatformIcon platform={lnk.platform} url={lnk.url} className="size-6" />
            </a>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {links.map((lnk, idx) => {
        const key = resolveSocialPlatform(lnk.platform, lnk.url);
        const label = lnk.label?.trim() || lnk.platform || PLATFORM_LABELS[key];
        return (
          <a
            key={idx}
            href={lnk.url}
            target="_blank"
            rel="noreferrer"
            title={`${PLATFORM_LABELS[key]} — ${lnk.url}`}
            aria-label={`Open ${label}`}
            className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-3 text-xs font-semibold text-foreground shadow-xs transition hover:-translate-y-0.5 hover:border-brand hover:text-brand"
          >
            <SocialPlatformIcon platform={lnk.platform} url={lnk.url} className="size-6 shrink-0" />
            <span className="truncate">{label}</span>
          </a>
        );
      })}
    </div>
  );
}
