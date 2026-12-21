import { NextRequest, NextResponse } from "next/server";
import {
  BACKEND_BASE_URL,
  mapBackendRepo,
  serverBackendHeaders,
  type RawBackendRepo,
} from "@/lib/server-api";
import { fetchGithubTrending } from "@/lib/github-trending";
import type { RepoSummary } from "@/lib/types";

function extractBackendItems(payload: unknown): RawBackendRepo[] {
  const p = payload as
    | RawBackendRepo[]
    | { items?: RawBackendRepo[]; results?: RawBackendRepo[] }
    | null;
  if (Array.isArray(p)) return p;
  if (Array.isArray(p?.items)) return p.items;
  if (Array.isArray(p?.results)) return p.results;
  return [];
}

async function trendingFallback(params: {
  sort: string;
  platform: string | null;
  category: string | null;
  q: string | null;
  page: number;
  limit: number;
}): Promise<{ items: RepoSummary[]; total: number; hasMore: boolean } | null> {
  try {
    const result = await fetchGithubTrending({
      sort: params.sort,
      platform: params.platform,
      category: params.category,
      q: params.q,
      page: params.page,
      limit: params.limit,
    });
    return {
      items: result.items,
      total: result.total,
      hasMore: result.hasMore,
    };
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const platform = sp.get("platform");
  const mode = sp.get("mode") || "feed";
  const category = sp.get("category");
  const page = Math.max(1, Number(sp.get("page") || "1") || 1);
  const limit = Math.min(40, Math.max(1, Number(sp.get("limit") || "24") || 24));
  const sort = sp.get("sort") || "stars";

  // Live GitHub Trending: query GitHub directly (with category terms) so
  // trending projects appear even when they are not yet in the catalog.
  if (mode === "trending") {
    const fallback = await trendingFallback({
      sort,
      platform,
      category,
      q: sp.get("q"),
      page,
      limit,
    });
    if (fallback) {
      return NextResponse.json({
        ...fallback,
        page,
        source: "github-trending",
      });
    }
  }

  try {
    let url: string;
    if (mode === "charts" || mode === "trending") {
      const qs = new URLSearchParams();
      if (platform && platform !== "All") {
        qs.set("platform", platform.toLowerCase());
      }
      qs.set("sort", sort);
      qs.set("limit", String(limit));
      qs.set("offset", String((page - 1) * limit));
      qs.set("q", sp.get("q") || "app");
      url = `${BACKEND_BASE_URL}/search?${qs.toString()}`;
    } else if (category && category !== "All") {
      const platSegment = platform && platform !== "All" ? platform.toLowerCase() : "all";
      url = `${BACKEND_BASE_URL}/categories/${encodeURIComponent(category.toLowerCase())}/${encodeURIComponent(platSegment)}`;
    } else {
      const qs = new URLSearchParams();
      if (platform && platform !== "All") {
        qs.set("platform", platform.toLowerCase());
      }
      qs.set("page", String(page));
      qs.set("limit", String(limit));
      url = `${BACKEND_BASE_URL}/feed?${qs.toString()}`;
    }

    let res = await fetch(url, {
      headers: serverBackendHeaders(),
      next: { revalidate: 120 },
    });

    // If category endpoint misses, gracefully fall back to feed
    if (!res.ok && category && category !== "All") {
      const qs = new URLSearchParams();
      if (platform && platform !== "All") {
        qs.set("platform", platform.toLowerCase());
      }
      qs.set("page", String(page));
      qs.set("limit", String(limit));
      res = await fetch(`${BACKEND_BASE_URL}/feed?${qs.toString()}`, {
        headers: serverBackendHeaders(),
        next: { revalidate: 120 },
      });
    }

    if (res.ok) {
      const payload = await res.json();
      const rawItems = extractBackendItems(payload);
      const items = rawItems.map((r) => mapBackendRepo(r));
      const hasMore =
        typeof payload?.hasMore === "boolean"
          ? payload.hasMore
          : items.length >= limit;

      if (items.length > 0 || mode === "feed") {
        return NextResponse.json({
          items,
          page,
          hasMore,
          total: typeof payload?.total === "number" ? payload.total : null,
          source: "backend",
        });
      }
    }

    if (res.status === 429 && mode !== "trending") {
      const fallback = await trendingFallback({
        sort,
        platform,
        category,
        q: sp.get("q"),
        page,
        limit,
      });
      if (fallback) {
        return NextResponse.json({ ...fallback, page, source: "github-trending" });
      }
      return NextResponse.json(
        { error: "Upstream rate limit reached. Try again shortly." },
        { status: 429 },
      );
    }

    if (mode === "charts" || mode === "trending") {
      const fallback = await trendingFallback({
        sort,
        platform,
        category,
        q: sp.get("q"),
        page,
        limit,
      });
      if (fallback) {
        return NextResponse.json({ ...fallback, page, source: "github-trending" });
      }
    }

    if (res.status === 429) {
      return NextResponse.json(
        { error: "Upstream rate limit reached. Try again shortly." },
        { status: 429 },
      );
    }

    return NextResponse.json(
      { error: `Upstream feed returned status ${res.status}.` },
      { status: 502 },
    );
  } catch {
    if (mode === "charts" || mode === "trending") {
      const fallback = await trendingFallback({
        sort,
        platform,
        category,
        q: sp.get("q"),
        page,
        limit,
      });
      if (fallback) {
        return NextResponse.json({ ...fallback, page, source: "github-trending" });
      }
    }
    return NextResponse.json(
      { error: "Unable to reach the open-source catalog backend." },
      { status: 502 },
    );
  }
}
