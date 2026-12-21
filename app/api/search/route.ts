import { NextRequest, NextResponse } from "next/server";
import {
  BACKEND_BASE_URL,
  isValidForgeHost,
  mapBackendRepo,
  serverBackendHeaders,
  serverGithubHeaders,
  type RawBackendRepo,
} from "@/lib/server-api";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim();
  const platform = sp.get("platform");
  const sort = sp.get("sort") || "best";
  const host = (sp.get("host") || "github.com").trim().toLowerCase();
  const page = Math.max(1, Number(sp.get("page") || "1") || 1);
  const limit = 24;

  if (!q) {
    return NextResponse.json({ items: [], total: 0, host });
  }

  if (!isValidForgeHost(host)) {
    return NextResponse.json({ error: "Invalid forge host." }, { status: 400 });
  }

  try {
    // Forgejo / Codeberg search path
    if (host !== "github.com" && host !== "www.github.com") {
      const qs = new URLSearchParams({
        q,
        page: String(page),
        limit: String(limit),
      });
      const res = await fetch(`https://${host}/api/v1/repos/search?${qs.toString()}`, {
        headers: {
          Accept: "application/json",
          "User-Agent": "SuperHyperStore-Web/1.9.4",
        },
        next: { revalidate: 60 },
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: `Forgejo host ${host} returned status ${res.status}.` },
          { status: 502 },
        );
      }
      const data = (await res.json()) as { data?: Array<Record<string, unknown>> };
      const rows = Array.isArray(data.data) ? data.data : [];
      const items = rows.map((r) => {
        const owner = (r.owner as Record<string, unknown>) || {};
        return mapBackendRepo(
          {
            id: Number(r.id || 0),
            name: String(r.name || ""),
            full_name: String(r.full_name || ""),
            owner: {
              login: String(owner.login || owner.username || ""),
              avatar_url: String(owner.avatar_url || ""),
            },
            description: (r.description as string | null) ?? null,
            default_branch: String(r.default_branch || "main"),
            html_url: String(r.html_url || ""),
            stargazers_count: Number(r.stars_count || 0),
            forks_count: Number(r.forks_count || 0),
            language: (r.language as string | null) ?? null,
            updated_at: String(r.updated_at || ""),
            archived: Boolean(r.archived),
          },
          host,
        );
      });
      return NextResponse.json({ items, total: items.length, host });
    }

    // Primary: Komi Store backend search
    const qs = new URLSearchParams({
      q,
      limit: String(limit),
      offset: String((page - 1) * limit),
    });
    if (platform && platform !== "All") {
      qs.set("platform", platform.toLowerCase());
    }
    if (sort === "stars" || sort === "updated" || sort === "downloads") {
      qs.set("sort", sort);
    }

    const backendRes = await fetch(`${BACKEND_BASE_URL}/search?${qs.toString()}`, {
      headers: serverBackendHeaders(),
      next: { revalidate: 60 },
    });

    if (backendRes.ok) {
      const payload = await backendRes.json();
      const rawItems: RawBackendRepo[] = Array.isArray(payload?.items)
        ? payload.items
        : Array.isArray(payload?.results)
          ? payload.results
          : [];
      return NextResponse.json({
        items: rawItems.map((r) => mapBackendRepo(r)),
        total: typeof payload?.total === "number" ? payload.total : rawItems.length,
        host: "github.com",
      });
    }

    // Fallback: direct GitHub Search API
    const ghQs = new URLSearchParams({
      q,
      per_page: String(limit),
      page: String(page),
    });
    if (sort === "stars" || sort === "updated") {
      ghQs.set("sort", sort);
    }
    const ghRes = await fetch(`https://api.github.com/search/repositories?${ghQs.toString()}`, {
      headers: serverGithubHeaders(),
      next: { revalidate: 60 },
    });
    if (!ghRes.ok) {
      return NextResponse.json(
        { error: `Search unavailable (status ${ghRes.status}).` },
        { status: ghRes.status === 429 ? 429 : 502 },
      );
    }
    const ghData = (await ghRes.json()) as {
      items?: RawBackendRepo[];
      total_count?: number;
    };
    return NextResponse.json({
      items: (ghData.items ?? []).map((r) => mapBackendRepo(r)),
      total: ghData.total_count ?? 0,
      host: "github.com",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to complete search request." },
      { status: 502 },
    );
  }
}
