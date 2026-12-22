import type { BundleRuntime } from "./merge-workflow";
import { detectVersionScheme, isPreReleaseTag, normalizeVersion } from "./version-math";
import type { SponsorSlot, SuperHyperAppManifest } from "./types";

export const SUPERHYPERSOURCE_ORG = "superhypersource";
export const SUPERHYPERSOURCE_URL = `https://github.com/${SUPERHYPERSOURCE_ORG}`;
export const REGISTRY_SITE_URL =
  "https://superhypersource.github.io/superhyperstore-registry/";
export const REGISTRY_APPS_JSON_URL = `${REGISTRY_SITE_URL}apps.json`;
export const REGISTRY_SPONSORS_JSON_URL = `${REGISTRY_SITE_URL}sponsors.json`;

export type OrgCategory =
  | "All"
  | "Storefront"
  | "Stitch & Launch"
  | "Developer Tools"
  | "Foundation";

export interface OrgReleaseAsset {
  name: string;
  size: number;
  downloadCount: number;
  downloadUrl: string;
  digest: string | null;
}

export interface OrgRelease {
  tagName: string;
  name: string;
  prerelease: boolean;
  publishedAt: string | null;
  htmlUrl: string;
  versionNormalized: string;
  versionScheme: string;
  assets: OrgReleaseAsset[];
}

export interface OrgRepoOverview {
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  language: string | null;
  license: string | null;
  stars: number;
  forks: number;
  defaultBranch: string;
  pushedAt: string | null;
  topics: string[];
  category: Exclude<OrgCategory, "All">;
  role: string;
  defaultRuntime: BundleRuntime;
  defaultAccepts: string;
  defaultOutputs: string;
  releases: OrgRelease[];
  tags: string[];
  latestVersion: string | null;
  latestReleaseUrl: string | null;
  releaseCount: number;
  assetCount: number;
  totalDownloads: number;
}

export interface OrgEcosystemEdge {
  from: string;
  to: string;
  label: string;
}

export interface RepoSetupGuide {
  repo: string;
  title: string;
  summary: string;
  commands: string[];
  liveUrl?: string;
}

export interface OrgProfile {
  login: string;
  name: string;
  description: string;
  htmlUrl: string;
  avatarUrl: string | null;
  publicRepos: number;
}

export interface OrgApiResponse {
  org: OrgProfile;
  repos: OrgRepoOverview[];
  registryApps: SuperHyperAppManifest[];
  sponsors: SponsorSlot[];
  edges: OrgEcosystemEdge[];
  setupGuides: RepoSetupGuide[];
  rateLimited: boolean;
  partialErrors: string[];
  fetchedAt: string;
}

interface RepoBlueprint {
  name: string;
  category: Exclude<OrgCategory, "All">;
  role: string;
  fallbackDescription: string;
  fallbackHomepage?: string;
  defaultRuntime: BundleRuntime;
  defaultAccepts: string;
  defaultOutputs: string;
}

export const KNOWN_REPO_BLUEPRINTS: Record<string, RepoBlueprint> = {
  superhyperstore: {
    name: "superhyperstore",
    category: "Storefront",
    role: "Flagship App Store Client",
    fallbackDescription:
      "Open-source app store for developers' releases on GitHub, Codeberg & Forgejo",
    fallbackHomepage: "https://github.com/superhypersource/superhyperstore",
    defaultRuntime: "native-apk",
    defaultAccepts: "repo/url",
    defaultOutputs: "app/release",
  },
  "superhyperstore-registry": {
    name: "superhyperstore-registry",
    category: "Storefront",
    role: "Git-Backed CDN Manifest Feed",
    fallbackDescription:
      "Git-backed app manifest registry, gitStream auto-merge rules, and zero-tracking sponsor feed for SuperHyperStore",
    fallbackHomepage: REGISTRY_SITE_URL,
    defaultRuntime: "capacitor-webview",
    defaultAccepts: "manifest/json",
    defaultOutputs: "cdn/feed",
  },
  "superhyperstore-starter": {
    name: "superhyperstore-starter",
    category: "Storefront",
    role: "AI-to-APK Submission Template",
    fallbackDescription:
      "AI-to-APK starter template for SuperHyperStore (Google AI Studio Android + Capacitor)",
    defaultRuntime: "native-apk",
    defaultAccepts: "project/source",
    defaultOutputs: "android/apk",
  },
  "superhyperstore-webapk-template": {
    name: "superhyperstore-webapk-template",
    category: "Storefront",
    role: "WebView APK Deployment Template",
    fallbackDescription:
      "Template for deploying web projects as SuperHyperStore Android WebView APKs",
    defaultRuntime: "capacitor-webview",
    defaultAccepts: "web/url",
    defaultOutputs: "android/apk",
  },
  repostitch: {
    name: "repostitch",
    category: "Stitch & Launch",
    role: "Browser Repo Composition Engine",
    fallbackDescription:
      "Stitch open-source GitHub repositories into one live, playable frontend in the browser",
    fallbackHomepage: "https://superhypersource.github.io/repostitch/",
    defaultRuntime: "capacitor-webview",
    defaultAccepts: "github/repos",
    defaultOutputs: "web/bundle",
  },
  "repostitch-launch": {
    name: "repostitch-launch",
    category: "Stitch & Launch",
    role: "v1.0.0 Launch Hub & Press Deck",
    fallbackDescription:
      "RepoStitch v1.0.0 launch hub, press broadside deck, Q1 2027 community-growth proposal, and GitHub launch kit",
    fallbackHomepage: "https://superhypersource.github.io/repostitch-launch/",
    defaultRuntime: "capacitor-webview",
    defaultAccepts: "release/v1",
    defaultOutputs: "deck/html",
  },
  "super-cli": {
    name: "super-cli",
    category: "Developer Tools",
    role: "Flagship CLI + MCP Server",
    fallbackDescription:
      "Flagship CLI + MCP-first developer tool from superhypersource (Phase 1 TypeScript, Phase 2 Rust native seam)",
    fallbackHomepage: "https://superhypersource.github.io/super-cli/",
    defaultRuntime: "remote-stream",
    defaultAccepts: "cli/mcp",
    defaultOutputs: "stdio/json",
  },
  hypergit: {
    name: "hypergit",
    category: "Developer Tools",
    role: "Git Workbench, TUI & MCP",
    fallbackDescription:
      "Clean-room, Hyper Open-Source Git workbench, TUI, CLI, and stdio MCP server (AGPLv3)",
    fallbackHomepage: "https://superhypersource.github.io/hypergit/",
    defaultRuntime: "remote-stream",
    defaultAccepts: "git/repo",
    defaultOutputs: "tui/mcp",
  },
  "devstack-box": {
    name: "devstack-box",
    category: "Developer Tools",
    role: "Docker & DevContainer Generator",
    fallbackDescription:
      "Modular Docker, DevContainer, Idea-to-Stack & Browser Studio generator",
    fallbackHomepage: "https://superhypersource.github.io/devstack-box/",
    defaultRuntime: "capacitor-webview",
    defaultAccepts: "stack/spec",
    defaultOutputs: "docker/compose",
  },
  ".github": {
    name: ".github",
    category: "Foundation",
    role: "Org Manifesto & Brand Assets",
    fallbackDescription:
      "superhypersource organization profile, Super & Hyper Open-Source Manifesto, and brand assets",
    defaultRuntime: "capacitor-webview",
    defaultAccepts: "org/policy",
    defaultOutputs: "brand/assets",
  },
};

export const ECOSYSTEM_EDGES: OrgEcosystemEdge[] = [
  {
    from: ".github",
    to: "superhyperstore",
    label: "Brand & manifesto",
  },
  {
    from: "superhyperstore-registry",
    to: "superhyperstore",
    label: "Serves apps.json & sponsors.json",
  },
  {
    from: "superhyperstore-starter",
    to: "superhyperstore-registry",
    label: "Builds APK & opens manifest PR",
  },
  {
    from: "superhyperstore-webapk-template",
    to: "superhyperstore-registry",
    label: "Deploys WebView APK manifest",
  },
  {
    from: "repostitch",
    to: "superhyperstore",
    label: "Inspires Merge bundle UX",
  },
  {
    from: "repostitch",
    to: "repostitch-launch",
    label: "Ships v1.0.0 launch kit",
  },
  {
    from: "super-cli",
    to: "hypergit",
    label: "Shared CLI + MCP stdio contract",
  },
  {
    from: "devstack-box",
    to: "super-cli",
    label: "Local container & dev stack",
  },
];

export const REPO_SETUP_GUIDES: RepoSetupGuide[] = [
  {
    repo: "superhyperstore",
    title: "Run SuperHyperStore Locally",
    summary: "Start the Next.js storefront with live GitHub, Forgejo, and CDN registry feeds.",
    commands: [
      "git clone https://github.com/superhypersource/superhyperstore.git",
      "cd superhyperstore && npm install",
      "npm run dev",
    ],
  },
  {
    repo: "superhyperstore-registry",
    title: "Connect & Submit to the CDN Registry",
    summary: "Inspect verified manifests or submit an app PR to the Git-backed Pages feed.",
    commands: [
      `curl -s ${REGISTRY_APPS_JSON_URL} | jq .`,
      `curl -s ${REGISTRY_SPONSORS_JSON_URL} | jq .`,
      "git clone https://github.com/superhypersource/superhyperstore-registry.git",
    ],
    liveUrl: REGISTRY_SITE_URL,
  },
  {
    repo: "superhyperstore-starter",
    title: "Ship an App Using the AI-to-APK Starter",
    summary: "Create a repo from the starter template, configure superhyper.json, and tag a release.",
    commands: [
      "gh repo create my-app --template superhypersource/superhyperstore-starter --public",
      "cd my-app && edit superhyper.json",
      "git tag v0.1.0 && git push origin v0.1.0",
    ],
  },
  {
    repo: "repostitch",
    title: "Run RepoStitch & Launch Hub",
    summary: "Stitch multiple GitHub repos into one playable browser frontend.",
    commands: [
      "git clone https://github.com/superhypersource/repostitch.git",
      "cd repostitch && npm install && npm run dev",
    ],
    liveUrl: "https://superhypersource.github.io/repostitch/",
  },
  {
    repo: "super-cli",
    title: "CLI + MCP Developer Tools",
    summary: "Run super-cli, hypergit, or devstack-box over terminal or stdio MCP.",
    commands: [
      "git clone https://github.com/superhypersource/super-cli.git",
      "git clone https://github.com/superhypersource/hypergit.git",
      "git clone https://github.com/superhypersource/devstack-box.git",
    ],
    liveUrl: "https://superhypersource.github.io/super-cli/",
  },
  {
    repo: "merge-workflow",
    title: "Merge Bundle & APK Workflow",
    summary: "Export superhyper.json from Merge Studio and build an Android shell APK via GitHub Actions.",
    commands: [
      "cp ~/Downloads/*-superhyper.json ./superhyper.json",
      "mkdir -p .github/workflows && cp build-merged-apk.yml .github/workflows/",
      "git tag v1.0.0 && git push origin v1.0.0",
    ],
  },
];

export const ORG_CATEGORIES: OrgCategory[] = [
  "All",
  "Storefront",
  "Stitch & Launch",
  "Developer Tools",
  "Foundation",
];

export function getRepoBlueprint(repoName: string): RepoBlueprint {
  const known = KNOWN_REPO_BLUEPRINTS[repoName];
  if (known) return known;
  return {
    name: repoName,
    category: "Developer Tools",
    role: "Organization Repository",
    fallbackDescription: `Repository in the ${SUPERHYPERSOURCE_ORG} GitHub organization.`,
    defaultRuntime: "capacitor-webview",
    defaultAccepts: "source/git",
    defaultOutputs: "web/app",
  };
}

export function normalizeOrgRelease(raw: {
  tag_name?: string;
  name?: string | null;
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
}): OrgRelease {
  const tagName = (raw.tag_name || "untagged").trim();
  const scheme = detectVersionScheme(tagName);
  const assets: OrgReleaseAsset[] = (raw.assets || [])
    .filter((a) => Boolean(a.name && a.browser_download_url))
    .map((a) => ({
      name: String(a.name),
      size: typeof a.size === "number" ? a.size : 0,
      downloadCount: typeof a.download_count === "number" ? a.download_count : 0,
      downloadUrl: String(a.browser_download_url),
      digest: a.digest || null,
    }));

  return {
    tagName,
    name: (raw.name || tagName).trim(),
    prerelease: Boolean(raw.prerelease) || isPreReleaseTag(tagName),
    publishedAt: raw.published_at || null,
    htmlUrl: raw.html_url || `${SUPERHYPERSOURCE_URL}`,
    versionNormalized: normalizeVersion(tagName),
    versionScheme: scheme,
    assets,
  };
}

export function buildOrgRepoOverview(input: {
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
  releases?: OrgRelease[];
  tags?: string[];
}): OrgRepoOverview {
  const bp = getRepoBlueprint(input.name);
  const releases = input.releases || [];
  const tags = input.tags || [];
  const latestRelease = releases[0] || null;
  const assetCount = releases.reduce((sum, r) => sum + r.assets.length, 0);
  const totalDownloads = releases.reduce(
    (sum, r) => sum + r.assets.reduce((aSum, a) => aSum + a.downloadCount, 0),
    0,
  );
  const spdx =
    input.license?.spdx_id && input.license.spdx_id !== "NOASSERTION"
      ? input.license.spdx_id
      : null;

  return {
    name: input.name,
    fullName: `${SUPERHYPERSOURCE_ORG}/${input.name}`,
    description: input.description || bp.fallbackDescription,
    htmlUrl: input.html_url || `${SUPERHYPERSOURCE_URL}/${input.name}`,
    homepage: input.homepage || bp.fallbackHomepage || null,
    language: input.language || null,
    license: spdx,
    stars: typeof input.stargazers_count === "number" ? input.stargazers_count : 0,
    forks: typeof input.forks_count === "number" ? input.forks_count : 0,
    defaultBranch: input.default_branch || "main",
    pushedAt: input.pushed_at || null,
    topics: Array.isArray(input.topics) ? input.topics : [],
    category: bp.category,
    role: bp.role,
    defaultRuntime: bp.defaultRuntime,
    defaultAccepts: bp.defaultAccepts,
    defaultOutputs: bp.defaultOutputs,
    releases,
    tags,
    latestVersion: latestRelease?.tagName || tags[0] || null,
    latestReleaseUrl:
      latestRelease?.htmlUrl ||
      (tags[0]
        ? `${SUPERHYPERSOURCE_URL}/${input.name}/releases/tag/${encodeURIComponent(tags[0])}`
        : null),
    releaseCount: releases.length,
    assetCount,
    totalDownloads,
  };
}

export function sortOrgRepos(repos: OrgRepoOverview[]): OrgRepoOverview[] {
  const categoryRank: Record<Exclude<OrgCategory, "All">, number> = {
    Storefront: 0,
    "Stitch & Launch": 1,
    "Developer Tools": 2,
    Foundation: 3,
  };
  return [...repos].sort((a, b) => {
    const catDiff = categoryRank[a.category] - categoryRank[b.category];
    if (catDiff !== 0) return catDiff;
    if (b.releaseCount !== a.releaseCount) return b.releaseCount - a.releaseCount;
    if (b.assetCount !== a.assetCount) return b.assetCount - a.assetCount;
    return a.name.localeCompare(b.name);
  });
}

export function filterOrgRepos(
  repos: OrgRepoOverview[],
  opts: {
    category: OrgCategory;
    query: string;
    onlyWithReleases: boolean;
  },
): OrgRepoOverview[] {
  const q = opts.query.trim().toLowerCase();
  return repos.filter((repo) => {
    if (opts.category !== "All" && repo.category !== opts.category) return false;
    if (opts.onlyWithReleases && repo.releaseCount === 0) return false;
    if (!q) return true;
    return (
      repo.name.toLowerCase().includes(q) ||
      repo.role.toLowerCase().includes(q) ||
      (repo.description || "").toLowerCase().includes(q) ||
      (repo.language || "").toLowerCase().includes(q) ||
      (repo.latestVersion || "").toLowerCase().includes(q)
    );
  });
}

export function summarizeOrgEcosystem(repos: OrgRepoOverview[]): {
  totalRepos: number;
  totalReleases: number;
  totalAssets: number;
  totalDownloads: number;
  reposWithReleases: number;
  liveSites: number;
} {
  return repos.reduce(
    (acc, repo) => ({
      totalRepos: acc.totalRepos + 1,
      totalReleases: acc.totalReleases + repo.releaseCount,
      totalAssets: acc.totalAssets + repo.assetCount,
      totalDownloads: acc.totalDownloads + repo.totalDownloads,
      reposWithReleases: acc.reposWithReleases + (repo.releaseCount > 0 ? 1 : 0),
      liveSites: acc.liveSites + (repo.homepage ? 1 : 0),
    }),
    {
      totalRepos: 0,
      totalReleases: 0,
      totalAssets: 0,
      totalDownloads: 0,
      reposWithReleases: 0,
      liveSites: 0,
    },
  );
}

export function getConnectedEdgesForRepo(
  repoName: string,
  edges: OrgEcosystemEdge[] = ECOSYSTEM_EDGES,
): { incoming: OrgEcosystemEdge[]; outgoing: OrgEcosystemEdge[] } {
  return {
    incoming: edges.filter((e) => e.to === repoName),
    outgoing: edges.filter((e) => e.from === repoName),
  };
}
