import { mapBackendRepo, serverGithubHeaders, type RawBackendRepo } from "./server-api";
import type { RepoSummary } from "./types";

export type TrendingSort = "popular" | "rising" | "active";

export interface TrendingQueryOptions {
  sort?: string | null;
  language?: string | null;
  platform?: string | null;
  category?: string | null;
  q?: string | null;
  period?: string | null;
  limit?: number;
  page?: number;
}

export interface TrendingResult {
  items: RepoSummary[];
  total: number;
  page: number;
  hasMore: boolean;
  query: string;
}

function isoDaysAgo(days: number): string {
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

function safeKeyword(value: string | null | undefined, maxLength = 40): string {
  return (value || "")
    .replace(/[\r\n\t]/g, " ")
    .replace(/[^\w\s.+#-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function normalizeTrendingSort(value: string | null | undefined): TrendingSort {
  const v = (value || "").toLowerCase();
  if (v === "rising" || v === "new" || v === "created") return "rising";
  if (v === "active" || v === "updated" || v === "pushed") return "active";
  return "popular";
}

export function buildTrendingQuery(options: TrendingQueryOptions): {
  query: string;
  sort: TrendingSort;
  order: "desc";
} {
  const sort = normalizeTrendingSort(options.sort);
  const minStars =
    sort === "popular" ? "1000" : sort === "rising" ? "25" : "300";

  const terms: string[] = [`stars:>${minStars}`, "archived:false", "fork:false"];

  const periodParam = (options.period || "").toLowerCase();
  const windowDays =
    sort === "rising"
      ? periodParam === "monthly"
        ? 90
        : periodParam === "weekly"
          ? 30
          : 60
      : periodParam === "daily"
        ? 7
        : periodParam === "weekly"
          ? 30
          : periodParam === "monthly"
            ? 90
            : 0;

  if (sort === "rising") {
    terms.push(`created:>${isoDaysAgo(windowDays || 60)}`);
  } else if (sort === "active") {
    terms.push(`pushed:>${isoDaysAgo(windowDays || 14)}`);
  } else if (windowDays > 0) {
    terms.push(`pushed:>${isoDaysAgo(windowDays)}`);
  }

  const language = safeKeyword(options.language, 24);
  if (language && language.toLowerCase() !== "all") {
    terms.push(`language:"${language.replace(/"/g, "")}"`);
  }

  const platform = safeKeyword(options.platform, 16).toLowerCase();
  if (platform && platform !== "all") {
    if (platform === "android") terms.push("android");
    else if (platform === "windows") terms.push("windows");
    else if (platform === "macos" || platform === "mac") terms.push("macos");
    else if (platform === "linux") terms.push("linux");
  }

  const category = safeKeyword(options.category, 20).toLowerCase();
  if (category && category !== "all" && category !== "verified" && category !== "litemode") {
    const categoryTerm: Record<string, string> = {
      ai: "ai",
      privacy: "privacy",
      networking: "network",
      media: "media",
      social: "social",
      reading: "reading",
      tools: "tool",
    };
    const mapped = categoryTerm[category] || category;
    if (mapped) terms.push(mapped);
  }

  const extra = safeKeyword(options.q, 80);
  if (extra) terms.push(extra);

  return { query: terms.join(" "), sort, order: "desc" };
}

export async function fetchGithubTrending(
  options: TrendingQueryOptions,
): Promise<TrendingResult> {
  const limit = Math.min(30, Math.max(6, options.limit ?? 18));
  const page = Math.max(1, Math.min(10, options.page ?? 1));
  const { query, order } = buildTrendingQuery(options);

  const qs = new URLSearchParams({
    q: query,
    sort: "stars",
    order,
    per_page: String(limit),
    page: String(page),
  });

  const headers: Record<string, string> = {
    ...serverGithubHeaders(),
    "X-GitHub-Api-Version": "2022-11-28",
  };

  const res = await fetch(`https://api.github.com/search/repositories?${qs.toString()}`, {
    headers,
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    throw new Error(`GitHub search returned status ${res.status}.`);
  }

  const payload = (await res.json()) as {
    items?: RawBackendRepo[];
    total_count?: number;
  };

  const rawItems = Array.isArray(payload.items) ? payload.items : [];
  const items = rawItems.map((item) => mapBackendRepo({ ...item, archived: false }, "github.com"));
  const total = typeof payload.total_count === "number" ? payload.total_count : items.length;

  return {
    items,
    total,
    page,
    hasMore: items.length >= limit && page * limit < total,
    query,
  };
}
