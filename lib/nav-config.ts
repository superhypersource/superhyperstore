import type { DiscoveryPlatform, FeedCategory } from "./types";
import { buildRepoDetailHref, parseRepositoryUrl } from "./repo-parser";

export type NavGroupId = "discover" | "ecosystem" | "system";

export interface AppRouteItem {
  href: string;
  label: string;
  shortLabel?: string;
  group: NavGroupId;
  description: string;
  iconKey:
    | "compass"
    | "flame"
    | "trending"
    | "search"
    | "layers"
    | "rocket"
    | "network"
    | "shield"
    | "bookmark"
    | "cpu"
    | "settings"
    | "login";
}

/**
 * Single source of truth for all application routes.
 * Prevents duplicate links across the desktop sidebar, mobile bar,
 * profile menu, and command bar.
 */
export const APP_ROUTES: AppRouteItem[] = [
  {
    href: "/",
    label: "Explore",
    group: "discover",
    description: "Storefront feed, live trending & CDN catalog",
    iconKey: "compass",
  },
  {
    href: "/trending",
    label: "GitHub Trending",
    shortLabel: "Trending",
    group: "discover",
    description: "Rising, active, and most-starred repos",
    iconKey: "flame",
  },
  {
    href: "/charts",
    label: "Top Charts",
    shortLabel: "Charts",
    group: "discover",
    description: "Ranked releases by stars, downloads & updates",
    iconKey: "trending",
  },
  {
    href: "/search",
    label: "Search",
    group: "discover",
    description: "Multi-forge search across GitHub & Forgejo",
    iconKey: "search",
  },
  {
    href: "/org",
    label: "Org Hub",
    group: "ecosystem",
    description: "superhypersource repos, releases & dependency map",
    iconKey: "network",
  },
  {
    href: "/alm",
    label: "ALM Control",
    shortLabel: "ALM",
    group: "ecosystem",
    description: "Dual-org control plane & exportable manifests",
    iconKey: "shield",
  },
  {
    href: "/deploy",
    label: "Deploy APK",
    shortLabel: "Deploy",
    group: "ecosystem",
    description: "Wrap your GitHub project into an Android APK",
    iconKey: "rocket",
  },
  {
    href: "/merge",
    label: "Merge Studio",
    shortLabel: "Merge",
    group: "ecosystem",
    description: "Bundle modules into superhyper.json + APK workflow",
    iconKey: "layers",
  },
  {
    href: "/you",
    label: "Library",
    group: "system",
    description: "Saved favourites, tracked apps & imports",
    iconKey: "bookmark",
  },
  {
    href: "/runtime",
    label: "Runtimes",
    group: "system",
    description: "Local runtime bridges & plugins",
    iconKey: "cpu",
  },
  {
    href: "/tweaks",
    label: "Settings",
    group: "system",
    description: "Logo kit, theme modes, accents & motion",
    iconKey: "settings",
  },
  {
    href: "/login",
    label: "GitHub Sign In",
    shortLabel: "Sign in",
    group: "system",
    description: "Connect your GitHub account for deploys",
    iconKey: "login",
  },
];

export const NAV_GROUP_LABELS: Record<NavGroupId, string> = {
  discover: "Discover",
  ecosystem: "Build & Ecosystem",
  system: "Library & System",
};

export const MOBILE_BAR_HREFS = ["/", "/trending", "/org", "/deploy", "/you"] as const;

export function getMobileRoutes(): AppRouteItem[] {
  return MOBILE_BAR_HREFS.map(
    (href) => APP_ROUTES.find((r) => r.href === href)!,
  ).filter(Boolean);
}

export function getSidebarRoutes(): AppRouteItem[] {
  // Keep /login inside the Profile menu so the sidebar stays uncluttered
  return APP_ROUTES.filter((r) => r.href !== "/login");
}

export function countActiveStoreFilters(filters: {
  platform: DiscoveryPlatform;
  category: FeedCategory;
  maxRamMb: number;
}): number {
  let count = 0;
  if (filters.platform !== "All") count += 1;
  if (filters.category !== "All") count += 1;
  if (filters.maxRamMb > 0) count += 1;
  return count;
}

/**
 * Resolves a command-bar query into a direct route jump (exact route keyword,
 * GitHub/Forgejo URL, owner/repo shorthand) or falls back to /search?q=...
 */
export function resolveCommandDestination(
  rawInput: string,
  forgejoHosts: string[] = [],
): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "/search";

  // Direct route shortcuts like "/alm", "alm", "deploy", "org", "trending"
  const normalized = trimmed.toLowerCase();
  const routeAlias = APP_ROUTES.find(
    (r) =>
      r.href.toLowerCase() === normalized ||
      r.href.slice(1).toLowerCase() === normalized ||
      r.label.toLowerCase() === normalized ||
      r.shortLabel?.toLowerCase() === normalized,
  );
  if (routeAlias) return routeAlias.href;

  // Full repo URL
  const parsed = parseRepositoryUrl(trimmed, forgejoHosts);
  if (parsed) {
    return buildRepoDetailHref(parsed.owner, parsed.repo, parsed.host);
  }

  // owner/repo shorthand
  if (/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    const [owner, repo] = trimmed.split("/");
    return buildRepoDetailHref(owner, repo, "github.com");
  }

  return `/search?q=${encodeURIComponent(trimmed)}`;
}
