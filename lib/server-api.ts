import type { DiscoveryPlatform, ReleaseInfo, RepoSummary } from "./types";

export const BACKEND_ORIGIN =
  process.env.KOMI_BACKEND_ORIGIN || "https://api.github-store.org";
export const BACKEND_BASE_URL = `${BACKEND_ORIGIN}/v1`;
export const REGISTRY_BASE_URL =
  process.env.SUPERHYPER_REGISTRY_URL ||
  "https://superhypersource.github.io/superhyperstore-registry";

export function serverGithubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "SuperHyperStore-Web/1.9.4",
  };
  if (process.env.GITHUB_TOKEN?.trim()) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }
  return headers;
}

export function serverBackendHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "SuperHyperStore-Web/1.9.4",
  };
  if (process.env.GITHUB_TOKEN?.trim()) {
    headers["X-GitHub-Token"] = process.env.GITHUB_TOKEN.trim();
  }
  return headers;
}

export interface RawBackendRepo {
  id?: number;
  name?: string;
  fullName?: string;
  full_name?: string;
  owner?: {
    login?: string;
    avatarUrl?: string;
    avatar_url?: string;
    html_url?: string;
  };
  description?: string | null;
  defaultBranch?: string;
  default_branch?: string;
  htmlUrl?: string;
  html_url?: string;
  stargazersCount?: number;
  stargazers_count?: number;
  forksCount?: number;
  forks_count?: number;
  openIssuesCount?: number;
  open_issues_count?: number;
  language?: string | null;
  licenseSpdxId?: string | null;
  licenseName?: string | null;
  license?: { spdxId?: string; spdx_id?: string; name?: string } | null;
  topics?: string[] | null;
  topicCodes?: string[];
  updatedAt?: string;
  updated_at?: string;
  pushedAt?: string | null;
  pushed_at?: string | null;
  hasInstallersAndroid?: boolean;
  hasInstallersWindows?: boolean;
  hasInstallersMacos?: boolean;
  hasInstallersLinux?: boolean;
  hasInstallersIos?: boolean;
  downloadCount?: number;
  latestReleaseDate?: string | null;
  latestReleaseTag?: string | null;
  dailyStars?: number | null;
  rating?: { average?: number; count?: number; avg?: number; total?: number } | null;
  archived?: boolean;
}

export function mapBackendRepo(raw: RawBackendRepo, sourceHost?: string | null): RepoSummary {
  const platforms: DiscoveryPlatform[] = [];
  if (raw.hasInstallersAndroid) platforms.push("Android");
  if (raw.hasInstallersWindows) platforms.push("Windows");
  if (raw.hasInstallersMacos) platforms.push("Macos");
  if (raw.hasInstallersLinux) platforms.push("Linux");
  if (raw.hasInstallersIos) platforms.push("Ios");

  const ownerLogin = raw.owner?.login ?? "";
  const fullName = raw.fullName ?? raw.full_name ?? `${ownerLogin}/${raw.name ?? ""}`;
  const host = sourceHost || "github.com";

  return {
    id: raw.id ?? 0,
    name: raw.name ?? fullName.split("/")[1] ?? "",
    fullName,
    owner: {
      login: ownerLogin,
      avatarUrl: raw.owner?.avatarUrl ?? raw.owner?.avatar_url ?? "",
      htmlUrl: raw.owner?.html_url ?? `https://${host}/${ownerLogin}`,
    },
    description: raw.description ?? null,
    defaultBranch: raw.defaultBranch ?? raw.default_branch ?? "main",
    htmlUrl: raw.htmlUrl ?? raw.html_url ?? `https://${host}/${fullName}`,
    stargazersCount: raw.stargazersCount ?? raw.stargazers_count ?? 0,
    forksCount: raw.forksCount ?? raw.forks_count ?? 0,
    openIssuesCount: raw.openIssuesCount ?? raw.open_issues_count ?? 0,
    language: raw.language ?? null,
    licenseSpdxId:
      raw.licenseSpdxId ?? raw.license?.spdxId ?? raw.license?.spdx_id ?? null,
    licenseName: raw.licenseName ?? raw.license?.name ?? null,
    topics: Array.isArray(raw.topics) ? raw.topics : [],
    topicCodes: Array.isArray(raw.topicCodes) ? raw.topicCodes : [],
    updatedAt: raw.updatedAt ?? raw.updated_at ?? raw.latestReleaseDate ?? "",
    pushedAt: raw.pushedAt ?? raw.pushed_at ?? null,
    availablePlatforms: platforms,
    downloadCount: raw.downloadCount ?? 0,
    latestReleaseDate: raw.latestReleaseDate ?? null,
    latestReleaseTag: raw.latestReleaseTag ?? null,
    dailyStars: raw.dailyStars ?? null,
    rating:
      raw.rating && (raw.rating.count ?? raw.rating.total ?? 0) > 0
        ? {
            average: raw.rating.average ?? raw.rating.avg ?? 0,
            count: raw.rating.count ?? raw.rating.total ?? 0,
          }
        : null,
    sourceHost: sourceHost ?? null,
    archived: Boolean(raw.archived),
  };
}

export interface RawRelease {
  id?: number;
  tag_name?: string;
  tagName?: string;
  name?: string | null;
  body?: string | null;
  published_at?: string | null;
  publishedAt?: string | null;
  prerelease?: boolean;
  draft?: boolean;
  html_url?: string;
  htmlUrl?: string;
  assets?: Array<{
    id?: number;
    name?: string;
    content_type?: string;
    contentType?: string;
    size?: number;
    download_count?: number;
    downloadCount?: number;
    browser_download_url?: string;
    browserDownloadUrl?: string;
    digest?: string | null;
  }>;
}

export function mapRelease(raw: RawRelease): ReleaseInfo {
  return {
    id: raw.id ?? 0,
    tagName: raw.tag_name ?? raw.tagName ?? "",
    name: raw.name ?? null,
    body: raw.body ?? null,
    publishedAt: raw.published_at ?? raw.publishedAt ?? null,
    prerelease: Boolean(raw.prerelease),
    draft: Boolean(raw.draft),
    htmlUrl: raw.html_url ?? raw.htmlUrl ?? "",
    assets: (raw.assets ?? []).map((a) => ({
      id: a.id ?? 0,
      name: a.name ?? "",
      contentType: a.content_type ?? a.contentType ?? "application/octet-stream",
      size: a.size ?? 0,
      downloadCount: a.download_count ?? a.downloadCount ?? 0,
      browserDownloadUrl: a.browser_download_url ?? a.browserDownloadUrl ?? "",
      digest: a.digest ?? null,
    })),
  };
}

export function isValidSegment(value: string): boolean {
  return /^[A-Za-z0-9._-]+$/.test(value) && value.length <= 120;
}

export function isValidForgeHost(host: string): boolean {
  if (!host) return false;
  const lower = host.toLowerCase();
  if (lower === "github.com" || lower === "www.github.com") return true;
  if (!/^[a-z0-9.-]+$/.test(lower) || lower.includes("..")) return false;
  if (
    lower === "localhost" ||
    lower.startsWith("127.") ||
    lower.startsWith("10.") ||
    lower.startsWith("192.168.") ||
    lower.startsWith("169.254.") ||
    lower.startsWith("0.")
  ) {
    return false;
  }
  return lower.includes(".");
}
