import { NextRequest, NextResponse } from "next/server";
import {
  buildOrgRepoOverview,
  ECOSYSTEM_EDGES,
  KNOWN_REPO_BLUEPRINTS,
  normalizeOrgRelease,
  REPO_SETUP_GUIDES,
  sortOrgRepos,
  SUPERHYPERSOURCE_ORG,
  SUPERHYPERSOURCE_URL,
  type OrgApiResponse,
  type OrgProfile,
  type OrgRelease,
  type OrgRepoOverview,
} from "@/lib/org-ecosystem";
import { REGISTRY_BASE_URL, serverGithubHeaders } from "@/lib/server-api";
import { runtimeTrackFromId } from "@/lib/superhyper";
import type { SponsorSlot, SuperHyperAppManifest } from "@/lib/types";

const CACHE_TTL_MS = 5 * 60 * 1000;
let cachedResponse: { data: OrgApiResponse; expiresAt: number } | null = null;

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
}

interface RawGhRelease {
  tag_name?: string;
  name?: string | null;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string | null;
  html_url?: string;
  assets?: Array<{
    name?: string;
    size?: number;
    download_count?: number;
    browser_download_url?: string;
    digest?: string | null;
  }>;
}

interface RawRegistryApp {
  schema_version?: string;
  name: string;
  summary?: string | null;
  package_id: string;
  version: string;
  type: string;
  runtime_track?: string;
  source_builder?: string | null;
  artifact_type?: string;
  repo_url?: string | null;
  release_tag?: string | null;
  download_url?: string | null;
  sha256?: string | null;
  min_ram_mb?: number | null;
  max_apk_mb?: number | null;
  token_mode?: string | null;
  token_badge?: string | null;
  ram_tier?: string | null;
  ai_runtime_required?: string | null;
  quality_score?: number | null;
  developer: {
    github: string;
    upi_id?: string | null;
    sponsor_url?: string | null;
  };
}

interface RawSponsorSlot {
  id: string;
  placement?: string;
  title: string;
  tagline: string;
  cta_label: string;
  target_url: string;
  badge?: string;
  active?: boolean;
  expires_at?: string | null;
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
    const data = (await res.json()) as T;
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

export async function GET(req: NextRequest) {
  const forceRefresh = req.nextUrl.searchParams.get("refresh") === "1";

  if (!forceRefresh && cachedResponse && Date.now() < cachedResponse.expiresAt) {
    return NextResponse.json(cachedResponse.data);
  }

  const headers = serverGithubHeaders();
  let rateLimited = false;
  const partialErrors: string[] = [];

  const [orgRes, reposRes, appsRes, sponsorsRes] = await Promise.all([
    fetchJsonSafe<{
      login?: string;
      name?: string | null;
      description?: string | null;
      html_url?: string;
      avatar_url?: string | null;
      public_repos?: number;
    }>(`https://api.github.com/orgs/${SUPERHYPERSOURCE_ORG}`, headers),
    fetchJsonSafe<RawGhRepo[]>(
      `https://api.github.com/orgs/${SUPERHYPERSOURCE_ORG}/repos?per_page=50&sort=updated`,
      headers,
    ),
    fetchJsonSafe<{ apps?: RawRegistryApp[] }>(
      `${REGISTRY_BASE_URL}/apps.json`,
      { Accept: "application/json" },
    ),
    fetchJsonSafe<{ slots?: RawSponsorSlot[] }>(
      `${REGISTRY_BASE_URL}/sponsors.json`,
      { Accept: "application/json" },
    ),
  ]);

  if (orgRes.status === 403 || orgRes.status === 429 || reposRes.status === 403 || reposRes.status === 429) {
    rateLimited = true;
  }

  let registryApps: SuperHyperAppManifest[] = [];
  if (appsRes.ok && Array.isArray(appsRes.data?.apps)) {
    registryApps = appsRes.data.apps.map((item) => ({
      schemaVersion: item.schema_version ?? "0.2",
      name: item.name,
      summary: item.summary ?? null,
      packageId: item.package_id,
      version: item.version,
      type: item.type,
      runtimeTrack: runtimeTrackFromId(item.runtime_track),
      sourceBuilder: item.source_builder ?? null,
      artifactType: item.artifact_type ?? ".apk",
      repoUrl: item.repo_url ?? null,
      releaseTag: item.release_tag ?? null,
      downloadUrl: item.download_url ?? null,
      sha256: item.sha256 ?? null,
      minRamMb: item.min_ram_mb ?? null,
      maxApkMb: item.max_apk_mb ?? null,
      tokenMode: item.token_mode ?? null,
      tokenBadge: item.token_badge ?? null,
      ramTier: item.ram_tier ?? null,
      aiRuntimeRequired: item.ai_runtime_required ?? null,
      qualityScore: item.quality_score ?? null,
      developer: {
        github: item.developer?.github ?? "unknown",
        upiId: item.developer?.upi_id ?? null,
        sponsorUrl: item.developer?.sponsor_url ?? null,
      },
    }));
  } else {
    partialErrors.push("Could not reach registry apps.json feed.");
  }

  let sponsors: SponsorSlot[] = [];
  if (sponsorsRes.ok && Array.isArray(sponsorsRes.data?.slots)) {
    const now = Date.now();
    sponsors = sponsorsRes.data.slots
      .filter((s) => {
        if (s.active === false) return false;
        if (s.expires_at) {
          const exp = Date.parse(s.expires_at);
          if (!Number.isNaN(exp) && exp < now) return false;
        }
        return true;
      })
      .map((s) => ({
        id: s.id,
        placement: s.placement ?? "home_featured",
        title: s.title,
        tagline: s.tagline,
        ctaLabel: s.cta_label,
        targetUrl: s.target_url,
        badge: s.badge ?? "Sponsor",
        active: true,
        expiresAt: s.expires_at ?? null,
      }));
  }

  let repos: OrgRepoOverview[] = [];

  if (reposRes.ok && Array.isArray(reposRes.data)) {
    const activeRepos = reposRes.data.filter((r) => !r.archived);

    repos = await Promise.all(
      activeRepos.map(async (rawRepo) => {
        let releases: OrgRelease[] = [];
        let tags: string[] = [];

        if (!rateLimited) {
          const relRes = await fetchJsonSafe<RawGhRelease[]>(
            `https://api.github.com/repos/${SUPERHYPERSOURCE_ORG}/${encodeURIComponent(rawRepo.name)}/releases?per_page=10`,
            headers,
          );
          if (relRes.status === 403 || relRes.status === 429) {
            rateLimited = true;
          } else if (relRes.ok && Array.isArray(relRes.data)) {
            releases = relRes.data
              .filter((r) => !r.draft)
              .map((r) => normalizeOrgRelease(r));
          }

          if (!rateLimited && releases.length > 0) {
            const tagRes = await fetchJsonSafe<Array<{ name?: string }>>(
              `https://api.github.com/repos/${SUPERHYPERSOURCE_ORG}/${encodeURIComponent(rawRepo.name)}/tags?per_page=10`,
              headers,
            );
            if (tagRes.ok && Array.isArray(tagRes.data)) {
              tags = tagRes.data
                .map((t) => t.name || "")
                .filter(Boolean);
            }
          }
        }

        return buildOrgRepoOverview({
          ...rawRepo,
          releases,
          tags,
        });
      }),
    );
  } else {
    partialErrors.push(
      rateLimited
        ? "GitHub API rate limit reached; showing known repository links without live release metadata."
        : "Unable to reach GitHub API for organization repositories.",
    );
    repos = Object.keys(KNOWN_REPO_BLUEPRINTS).map((name) =>
      buildOrgRepoOverview({ name, releases: [], tags: [] }),
    );
  }

  const sortedRepos = sortOrgRepos(repos);

  const org: OrgProfile = {
    login: orgRes.data?.login || SUPERHYPERSOURCE_ORG,
    name: orgRes.data?.name || "superhypersource",
    description:
      orgRes.data?.description ||
      "Super & Hyper Open-Source — app store, registry, starter templates, and CLI + MCP-first developer tools.",
    htmlUrl: orgRes.data?.html_url || SUPERHYPERSOURCE_URL,
    avatarUrl: orgRes.data?.avatar_url || null,
    publicRepos: orgRes.data?.public_repos || sortedRepos.length,
  };

  const payload: OrgApiResponse = {
    org,
    repos: sortedRepos,
    registryApps,
    sponsors,
    edges: ECOSYSTEM_EDGES,
    setupGuides: REPO_SETUP_GUIDES,
    rateLimited,
    partialErrors,
    fetchedAt: new Date().toISOString(),
  };

  // Only cache clean or partially cached responses; if completely rate limited, cache briefly (60s)
  cachedResponse = {
    data: payload,
    expiresAt: Date.now() + (rateLimited ? 60_000 : CACHE_TTL_MS),
  };

  return NextResponse.json(payload);
}
