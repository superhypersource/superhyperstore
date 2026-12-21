import { NextRequest, NextResponse } from "next/server";
import { fetchGithubTrending, normalizeTrendingSort } from "@/lib/github-trending";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const limit = Math.max(6, Math.min(30, Number(sp.get("limit") || "18") || 18));
  const page = Math.max(1, Math.min(10, Number(sp.get("page") || "1") || 1));

  try {
    const result = await fetchGithubTrending({
      sort: sp.get("sort"),
      language: sp.get("language"),
      platform: sp.get("platform"),
      category: sp.get("category"),
      q: sp.get("q"),
      period: sp.get("period"),
      limit,
      page,
    });

    return NextResponse.json(
      {
        ...result,
        sort: normalizeTrendingSort(sp.get("sort")),
        source: "github",
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "GitHub trending unavailable.";
    const rateLimited = /403|429/.test(message);
    return NextResponse.json(
      {
        error: rateLimited
          ? "GitHub API rate limit reached. Add GITHUB_TOKEN or try again shortly."
          : message,
      },
      { status: rateLimited ? 429 : 502 },
    );
  }
}
