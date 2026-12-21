import type { RepositoryReference } from "./types";

const KNOWN_FORGEJO_HOSTS = new Set([
  "codeberg.org",
  "git.disroot.org",
  "gitea.com",
]);

const URL_REGEX = /^(?:https?:\/\/)?([^/\s]+)\/([^/\s]+)\/([^/\s?#]+)(?:[/?#].*)?$/i;

function looksLikeForgejoHost(host: string): boolean {
  const lower = host.toLowerCase();
  return (
    lower.includes("forgejo") ||
    lower.includes("gitea") ||
    lower.startsWith("git.")
  );
}

export function parseRepositoryUrl(
  rawUrl: string,
  additionalForgejoHosts: string[] = [],
): RepositoryReference | null {
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  const match = URL_REGEX.exec(trimmed);
  if (!match) return null;
  const host = match[1].toLowerCase();
  const owner = match[2];
  let repo = match[3];
  if (repo.toLowerCase().endsWith(".git") && repo.length > 4) {
    repo = repo.slice(0, -4);
  }
  if (!owner || !repo) return null;

  const userHosts = new Set(
    additionalForgejoHosts.map((h) => h.trim().toLowerCase()).filter(Boolean),
  );

  if (host === "github.com" || host === "www.github.com") {
    return { sourceKind: "github", host: "github.com", owner, repo };
  }
  if (
    KNOWN_FORGEJO_HOSTS.has(host) ||
    userHosts.has(host) ||
    looksLikeForgejoHost(host)
  ) {
    return { sourceKind: "forgejo", host, owner, repo };
  }
  return null;
}

export function buildRepoDetailHref(
  owner: string,
  repo: string,
  sourceHost?: string | null,
): string {
  const base = `/apps/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  if (sourceHost && sourceHost !== "github.com") {
    return `${base}?host=${encodeURIComponent(sourceHost)}`;
  }
  return base;
}
