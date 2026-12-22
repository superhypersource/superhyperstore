import { NextRequest, NextResponse } from "next/server";
import {
  ALM_ORGS,
  ALM_STAGES,
  classifyAlmRepo,
  DUAL_ORG_EDGES,
  type AlmApiResponse,
  type AlmOrgLogin,
  type AlmOrgSummary,
  type AlmRepoRecord,
} from "@/lib/alm-control-plane";
import { serverGithubHeaders } from "@/lib/server-api";

const CACHE_TTL_MS = 5 * 60 * 1000;
let cachedPayload: { data: AlmApiResponse; expiresAt: number } | null = null;

interface RawGhOrg {
  login?: string;
  name?: string | null;
  description?: string | null;
  html_url?: string;
  avatar_url?: string | null;
  public_repos?: number;
}

interface RawGhRepo {
  name: string;
  description?: string | null;
  html_url?: string;
  homepage?: string | null;
  language?: string | null;
  license?: { spdx_id?: string | null } | null;
  stargazers_count?: number;
  forks_count?: number;
  default_branch?: string;
  pushed_at?: string | null;
  topics?: string[];
  archived?: boolean;
  fork?: boolean;
}

async function fetchJsonSafe<T>(
  url: string,
  headers: Record<string, string>,
): Promise<{ ok: boolean; status: number; data: T | null }> {
  try {
    const res = await fetch(url, {
      headers,
      cache: "no-store",
    });
    if (!res.ok) {
      return { ok: false, status: res.status, data: null };
    }
    return { ok: true, status: res.status, data: (await res.json()) as T };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

async function fetchSingleOrg(
  login: AlmOrgLogin,
  headers: Record<string, string>,
): Promise<{
  summary: AlmOrgSummary;
  repos: AlmRepoRecord[];
  rateLimited: boolean;
  error?: string;
}> {
  let orgRes = await fetchJsonSafe<RawGhOrg>(
    `https://api.github.com/orgs/${login}`,
    headers,
  );
  let reposRes = await fetchJsonSafe<RawGhRepo[]>(
    `https://api.github.com/orgs/${login}/repos?per_page=100&sort=updated`,
    headers,
  );

  // Graceful fallback if an entity is a GitHub user account rather than an org
  if (orgRes.status === 404) {
    orgRes = await fetchJsonSafe<RawGhOrg>(
      `https://api.github.com/users/${login}`,
      headers,
    );
  }
  if (reposRes.status === 404) {
    reposRes = await fetchJsonSafe<RawGhRepo[]>(
      `https://api.github.com/users/${login}/repos?per_page=100&sort=updated`,
      headers,
    );
  }

  const rateLimited =
    orgRes.status === 403 ||
    orgRes.status === 429 ||
    reposRes.status === 403 ||
    reposRes.status === 429;

  if (!reposRes.ok || !Array.isArray(reposRes.data)) {
    const errMsg = rateLimited
      ? `GitHub API rate limit reached while reading ${login}.`
      : `Could not reach public repositories for ${login} (HTTP ${reposRes.status || "network"}).`;
    return {
      summary: {
        login,
        name: orgRes.data?.name || login,
        description:
          orgRes.data?.description ||
          `GitHub organization ${login} (live repository list currently unavailable).`,
        htmlUrl: orgRes.data?.html_url || `https://github.com/${login}`,
        avatarUrl: orgRes.data?.avatar_url || null,
        publicRepos: orgRes.data?.public_repos || 0,
        source: "unavailable",
        error: errMsg,
      },
      repos: [],
      rateLimited,
      error: errMsg,
    };
  }

  const activeRepos = reposRes.data.filter((r) => !r.archived);
  const repos: AlmRepoRecord[] = activeRepos.map((r) => {
    const topics = Array.isArray(r.topics) ? r.topics : [];
    const { stage, roleLabel, isDomainBlock } = classifyAlmRepo(
      login,
      r.name,
      r.description ?? null,
      topics,
    );
    const spdx =
      r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION"
        ? r.license.spdx_id
        : null;
    return {
      org: login,
      name: r.name,
      fullName: `${login}/${r.name}`,
      description: r.description ?? null,
      htmlUrl: r.html_url || `https://github.com/${login}/${r.name}`,
      homepage: r.homepage && r.homepage.trim() ? r.homepage.trim() : null,
      language: r.language ?? null,
      license: spdx,
      stars: typeof r.stargazers_count === "number" ? r.stargazers_count : 0,
      forks: typeof r.forks_count === "number" ? r.forks_count : 0,
      defaultBranch: r.default_branch || "main",
      pushedAt: r.pushed_at ?? null,
      topics,
      archived: Boolean(r.archived),
      isFork: Boolean(r.fork),
      stage,
      isDomainBlock,
      roleLabel,
    };
  });

  // Sort domain blocks after core repos, then by stars desc, then name asc
  repos.sort((a, b) => {
    if (a.isDomainBlock !== b.isDomainBlock) return a.isDomainBlock ? 1 : -1;
    if (b.stars !== a.stars) return b.stars - a.stars;
    return a.name.localeCompare(b.name);
  });

  const fallbackBio =
    login === "superhypersource"
      ? "Super & Hyper Open-Source — app store, CDN registry, APK templates, RepoStitch, and CLI + MCP tools."
      : `GitHub organization ${login}`;

  return {
    summary: {
      login,
      name: orgRes.data?.name || login,
      description: orgRes.data?.description?.trim() || fallbackBio,
      htmlUrl: orgRes.data?.html_url || `https://github.com/${login}`,
      avatarUrl: orgRes.data?.avatar_url || null,
      publicRepos: orgRes.data?.public_repos ?? repos.length,
      source: "live",
    },
    repos,
    rateLimited,
  };
}

export async function GET(req: NextRequest) {
  const forceRefresh = req.nextUrl.searchParams.get("refresh") === "1";
  if (!forceRefresh && cachedPayload && Date.now() < cachedPayload.expiresAt) {
    return NextResponse.json(cachedPayload.data);
  }

  const headers = serverGithubHeaders();
  const results = await Promise.all(
    ALM_ORGS.map((org) => fetchSingleOrg(org, headers)),
  );

  const rateLimited = results.some((r) => r.rateLimited);
  const partialErrors = results
    .map((r) => r.error)
    .filter((msg): msg is string => Boolean(msg));

  const payload: AlmApiResponse = {
    orgs: results.map((r) => r.summary),
    repos: results.flatMap((r) => r.repos),
    stages: ALM_STAGES,
    edges: DUAL_ORG_EDGES,
    rateLimited,
    partialErrors,
    fetchedAt: new Date().toISOString(),
  };

  cachedPayload = {
    data: payload,
    expiresAt: Date.now() + (rateLimited ? 60_000 : CACHE_TTL_MS),
  };

  return NextResponse.json(payload);
}
