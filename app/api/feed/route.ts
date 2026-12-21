import { NextRequest, NextResponse } from "next/server";
import {
  BACKEND_BASE_URL,
  mapBackendRepo,
  serverBackendHeaders,
  type RawBackendRepo,
} from "@/lib/server-api";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const platform = sp.get("platform");
  const mode = sp.get("mode") || "feed";
  const category = sp.get("category");
  const page = Math.max(1, Number(sp.get("page") || "1") || 1);
  const limit = Math.min(40, Math.max(1, Number(sp.get("limit") || "24") || 24));

  try {
    let url: string;
    if (mode === "charts" || mode === "trending") {
      const qs = new URLSearchParams();
      if (platform && platform !== "All") {
        qs.set("platform", platform.toLowerCase());
      }
      qs.set("sort", sp.get("sort") || "stars");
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

    if (res.status === 429) {
      return NextResponse.json(
        { error: "Upstream rate limit reached. Try again shortly." },
        { status: 429 },
      );
    }

    if (!res.ok) {
      return NextResponse.json(
        { error: `Upstream feed returned status ${res.status}.` },
        { status: 502 },
      );
    }

    const payload = await res.json();
    const rawItems: RawBackendRepo[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.items)
        ? payload.items
        : Array.isArray(payload?.results)
          ? payload.results
          : [];

    const items = rawItems.map((r) => mapBackendRepo(r));
    const hasMore =
      typeof payload?.hasMore === "boolean"
        ? payload.hasMore
        : items.length >= limit;

    return NextResponse.json({
      items,
      page,
      hasMore,
      total: typeof payload?.total === "number" ? payload.total : null,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reach the open-source catalog backend." },
      { status: 502 },
    );
  }
}
