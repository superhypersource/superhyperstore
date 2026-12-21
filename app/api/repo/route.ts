import { NextRequest, NextResponse } from "next/server";
import {
  BACKEND_BASE_URL,
  isValidForgeHost,
  isValidSegment,
  mapBackendRepo,
  mapRelease,
  serverBackendHeaders,
  serverGithubHeaders,
  type RawBackendRepo,
  type RawRelease,
} from "@/lib/server-api";
import type { ReleaseInfo, ReviewItem } from "@/lib/types";

const REPO_CACHE_TTL_MS = 2 * 60 * 1000;
const REPO_CACHE_MAX_ENTRIES = 40;
const repoCache = new Map<string, { payload: Record<string, unknown>; expiresAt: number }>();

function getCachedRepo(key: string): Record<string, unknown> | null {
  const entry = repoCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    repoCache.delete(key);
    return null;
  }
  return entry.payload;
}

function setCachedRepo(key: string, payload: Record<string, unknown>): void {
  if (repoCache.size >= REPO_CACHE_MAX_ENTRIES) {
    const oldestKey = repoCache.keys().next().value;
    if (oldestKey) repoCache.delete(oldestKey);
  }
  repoCache.set(key, { payload, expiresAt: Date.now() + REPO_CACHE_TTL_MS });
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const owner = (sp.get("owner") || "").trim();
  const repo = (sp.get("repo") || "").trim();
  const host = (sp.get("host") || "github.com").trim().toLowerCase();

  if (!isValidSegment(owner) || !isValidSegment(repo) || !isValidForgeHost(host)) {
    return NextResponse.json(
      { error: "Invalid repository reference." },
      { status: 400 },
    );
  }

  const cacheKey = `${host}:${owner.toLowerCase()}/${repo.toLowerCase()}`;
  const cached = getCachedRepo(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    // Non-GitHub Forgejo / Codeberg instance
    if (host !== "github.com" && host !== "www.github.com") {
      const headers = {
        Accept: "application/json",
        "User-Agent": "SuperHyperStore-Web/1.9.4",
      };
      const [repoRes, relRes, readmeRes] = await Promise.allSettled([
        fetch(`https://${host}/api/v1/repos/${owner}/${repo}`, {
          headers,
          next: { revalidate: 120 },
        }),
        fetch(`https://${host}/api/v1/repos/${owner}/${repo}/releases?limit=20`, {
          headers,
          cache: "no-store",
        }),
        fetch(`https://${host}/api/v1/repos/${owner}/${repo}/contents/README.md`, {
          headers,
          cache: "no-store",
        }),
      ]);

      if (repoRes.status !== "fulfilled" || !repoRes.value.ok) {
        return NextResponse.json(
          { error: `Could not load ${owner}/${repo} from ${host}.` },
          { status: 404 },
        );
      }

      const raw = (await repoRes.value.json()) as Record<string, unknown>;
      const ownerObj = (raw.owner as Record<string, unknown>) || {};
      const mapped = mapBackendRepo(
        {
          id: Number(raw.id || 0),
          name: String(raw.name || repo),
          full_name: String(raw.full_name || `${owner}/${repo}`),
          owner: {
            login: String(ownerObj.login || ownerObj.username || owner),
            avatar_url: String(ownerObj.avatar_url || ""),
          },
          description: (raw.description as string | null) ?? null,
          default_branch: String(raw.default_branch || "main"),
          html_url: String(raw.html_url || `https://${host}/${owner}/${repo}`),
          stargazers_count: Number(raw.stars_count || 0),
          forks_count: Number(raw.forks_count || 0),
          open_issues_count: Number(raw.open_issues_count || 0),
          language: (raw.language as string | null) ?? null,
          updated_at: String(raw.updated_at || ""),
          archived: Boolean(raw.archived),
        },
        host,
      );

      let releases: ReleaseInfo[] = [];
      if (relRes.status === "fulfilled" && relRes.value.ok) {
        const list = (await relRes.value.json()) as RawRelease[];
        releases = Array.isArray(list) ? list.map(mapRelease) : [];
      }

      let readme = "";
      if (readmeRes.status === "fulfilled" && readmeRes.value.ok) {
        const file = (await readmeRes.value.json()) as {
          content?: string;
          encoding?: string;
        };
        if (file.content && file.encoding === "base64") {
          readme = Buffer.from(file.content.replace(/\n/g, ""), "base64").toString("utf-8");
        }
      }

      const payload = { repo: mapped, releases, readme, reviews: [] };
      setCachedRepo(cacheKey, payload);
      return NextResponse.json(payload);
    }

    // GitHub repository: primary store backend + GitHub API fallback
    // Releases and README bypass Next.js's 2MB fetch Data Cache to avoid errors on large release lists (e.g. 2dust/v2rayN).
    const [repoRes, relRes, readmeRes, reviewsRes] = await Promise.allSettled([
      fetch(`${BACKEND_BASE_URL}/repo/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
        headers: serverBackendHeaders(),
        next: { revalidate: 120 },
      }),
      fetch(
        `${BACKEND_BASE_URL}/releases/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}?page=1&per_page=20`,
        {
          headers: serverBackendHeaders(),
          cache: "no-store",
        },
      ),
      fetch(`${BACKEND_BASE_URL}/readme/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
        headers: serverBackendHeaders(),
        cache: "no-store",
      }),
      fetch(
        `${BACKEND_BASE_URL}/repos/github/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/reviews?limit=20`,
        {
          headers: serverBackendHeaders(),
          next: { revalidate: 120 },
        },
      ),
    ]);

    let repoData: RawBackendRepo | null = null;
    if (repoRes.status === "fulfilled" && repoRes.value.ok) {
      repoData = (await repoRes.value.json()) as RawBackendRepo;
    } else {
      const ghRepo = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
        { headers: serverGithubHeaders(), next: { revalidate: 120 } },
      );
      if (ghRepo.ok) {
        repoData = (await ghRepo.json()) as RawBackendRepo;
      }
    }

    if (!repoData) {
      return NextResponse.json(
        { error: `Repository ${owner}/${repo} not found.` },
        { status: 404 },
      );
    }

    let releases: RawRelease[] = [];
    if (relRes.status === "fulfilled" && relRes.value.ok) {
      const payload = await relRes.value.json();
      releases = Array.isArray(payload) ? payload : [];
    }
    if (releases.length === 0) {
      const ghRel = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases?per_page=20`,
        { headers: serverGithubHeaders(), cache: "no-store" },
      );
      if (ghRel.ok) {
        const list = (await ghRel.json()) as RawRelease[];
        releases = Array.isArray(list) ? list : [];
      }
    }

    let readme = "";
    if (readmeRes.status === "fulfilled" && readmeRes.value.ok) {
      const payload = (await readmeRes.value.json()) as {
        content?: string;
        encoding?: string;
      };
      if (payload.content) {
        readme =
          payload.encoding === "base64"
            ? Buffer.from(payload.content.replace(/\n/g, ""), "base64").toString("utf-8")
            : payload.content;
      }
    }
    if (!readme) {
      const ghReadme = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`,
        { headers: serverGithubHeaders(), cache: "no-store" },
      );
      if (ghReadme.ok) {
        const payload = (await ghReadme.json()) as { content?: string; encoding?: string };
        if (payload.content && payload.encoding === "base64") {
          readme = Buffer.from(payload.content.replace(/\n/g, ""), "base64").toString("utf-8");
        }
      }
    }

    let reviews: ReviewItem[] = [];
    if (reviewsRes.status === "fulfilled" && reviewsRes.value.ok) {
      const data = (await reviewsRes.value.json()) as {
        items?: Array<Record<string, unknown>>;
      };
      reviews = (data.items ?? []).map((r) => ({
        id: String(r.id ?? ""),
        authorLogin: String(r.authorLogin ?? r.author_login ?? "user"),
        authorAvatarUrl: (r.authorAvatarUrl ?? r.author_avatar_url ?? null) as string | null,
        rating: Number(r.rating ?? 0),
        body: String(r.body ?? ""),
        version: (r.version ?? null) as string | null,
        createdAt: String(r.createdAt ?? r.created_at ?? ""),
        helpfulCount: Number(r.helpfulCount ?? r.helpful_count ?? 0),
        developerReply: null,
      }));
    }

    const payload = {
      repo: mapBackendRepo(repoData),
      releases: releases.map(mapRelease),
      readme,
      reviews,
    };
    setCachedRepo(cacheKey, payload);
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { error: "Unable to load repository details." },
      { status: 502 },
    );
  }
}
