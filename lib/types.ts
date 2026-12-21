export type DiscoveryPlatform =
  | "All"
  | "Android"
  | "Windows"
  | "Macos"
  | "Linux"
  | "Ios";

export type FeedCategory =
  | "All"
  | "Ai"
  | "Privacy"
  | "Networking"
  | "Media"
  | "Social"
  | "Reading"
  | "Tools";

export const FEED_CATEGORY_TOPICS: Record<FeedCategory, string[]> = {
  All: [],
  Ai: ["ai", "llm", "machine-learning", "ml"],
  Privacy: ["privacy", "security", "encryption", "vpn"],
  Networking: ["networking", "browser", "messaging", "chat", "dns"],
  Media: ["audio", "video", "photo", "music", "camera", "media"],
  Social: ["social", "fediverse", "mastodon", "matrix"],
  Reading: ["reader", "notes", "markdown", "rss", "ebook", "manga"],
  Tools: ["launcher", "backup", "self-hosted", "utility", "developer-tool", "terminal"],
};

export const DISCOVERY_PLATFORMS: DiscoveryPlatform[] = [
  "All",
  "Android",
  "Windows",
  "Macos",
  "Linux",
  "Ios",
];

export const FEED_CATEGORIES: FeedCategory[] = [
  "All",
  "Ai",
  "Privacy",
  "Networking",
  "Media",
  "Social",
  "Reading",
  "Tools",
];

export type AppArtifactType =
  | "ANDROID_APK"
  | "WEB_BUNDLE"
  | "WASM_MODULE"
  | "PYTHON_OR_SLM"
  | "LINUX_BINARY"
  | "WINDOWS_EXE"
  | "CLOUD_STREAM";

export type RuntimeTrack =
  | "native-android"
  | "capacitor-web"
  | "webview-only"
  | "proot-linux"
  | "local-slm"
  | "wine-box64";

export type SurfaceMode =
  | "NATIVE_INSTALLER"
  | "WEBVIEW_LOCALHOST"
  | "TERMINAL_UI"
  | "X11_WAYLAND"
  | "REMOTE_STREAM";

export interface SuperHyperDeveloper {
  github: string;
  upiId?: string | null;
  sponsorUrl?: string | null;
}

export interface SuperHyperAppManifest {
  schemaVersion: string;
  name: string;
  summary?: string | null;
  packageId: string;
  version: string;
  type: string;
  runtimeTrack: RuntimeTrack;
  artifactType: string;
  sourceBuilder?: string | null;
  repoUrl?: string | null;
  releaseTag?: string | null;
  downloadUrl?: string | null;
  sha256?: string | null;
  minRamMb?: number | null;
  maxApkMb?: number | null;
  tokenMode?: string | null;
  tokenBadge?: string | null;
  ramTier?: string | null;
  aiRuntimeRequired?: string | null;
  qualityScore?: number | null;
  developer: SuperHyperDeveloper;
}

export interface SponsorSlot {
  id: string;
  placement: string;
  title: string;
  tagline: string;
  ctaLabel: string;
  targetUrl: string;
  badge: string;
  active: boolean;
  expiresAt?: string | null;
}

export interface RepoRatingSummary {
  average: number;
  count: number;
  distribution?: Record<string, number>;
}

export interface RepoSummary {
  id: number;
  name: string;
  fullName: string;
  owner: {
    login: string;
    avatarUrl: string;
    htmlUrl: string;
  };
  description: string | null;
  defaultBranch: string;
  htmlUrl: string;
  stargazersCount: number;
  forksCount: number;
  openIssuesCount?: number;
  language: string | null;
  licenseSpdxId?: string | null;
  licenseName?: string | null;
  topics: string[];
  topicCodes: string[];
  updatedAt: string;
  pushedAt?: string | null;
  availablePlatforms: DiscoveryPlatform[];
  downloadCount: number;
  latestReleaseDate?: string | null;
  latestReleaseTag?: string | null;
  dailyStars?: number | null;
  rating?: RepoRatingSummary | null;
  sourceHost?: string | null;
  archived?: boolean;
}

export interface ReleaseAsset {
  id: number;
  name: string;
  contentType: string;
  size: number;
  downloadCount: number;
  browserDownloadUrl: string;
  digest?: string | null;
}

export interface ReleaseInfo {
  id: number;
  tagName: string;
  name: string | null;
  body: string | null;
  publishedAt: string | null;
  prerelease: boolean;
  draft: boolean;
  htmlUrl: string;
  assets: ReleaseAsset[];
}

export interface ReviewItem {
  id: string;
  authorLogin: string;
  authorAvatarUrl?: string | null;
  rating: number;
  body: string;
  version?: string | null;
  createdAt: string;
  helpfulCount: number;
  developerReply?: {
    body: string;
    createdAt: string;
  } | null;
}

export interface DeveloperProfile {
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  blog: string | null;
  publicRepos: number;
  followers: number;
  following: number;
}

export type MirrorType = "OFFICIAL" | "COMMUNITY";
export type TrafficKind = "RELEASE_ASSET" | "RAW_FILE";

export interface MirrorConfig {
  id: string;
  name: string;
  urlTemplate: string | null;
  type: MirrorType;
  trafficKinds: TrafficKind[];
  latencyMs?: number | null;
  status?: "UNKNOWN" | "REACHABLE" | "UNREACHABLE";
  lastCheckedAt?: number | null;
}

export interface RepositoryReference {
  sourceKind: "github" | "forgejo";
  host: string;
  owner: string;
  repo: string;
}

export interface SavedRepoRef {
  owner: string;
  repo: string;
  fullName: string;
  description: string | null;
  avatarUrl: string;
  stargazersCount: number;
  language: string | null;
  sourceHost?: string | null;
  latestReleaseTag?: string | null;
  savedAt: number;
}

export interface TrackedApp {
  id: string;
  owner: string;
  repo: string;
  fullName: string;
  name: string;
  avatarUrl: string;
  installedVersion: string;
  latestVersion?: string | null;
  sourceHost?: string | null;
  downloadUrl?: string | null;
  updateAvailable: boolean;
  lastCheckedAt?: number | null;
  skippedVersion?: string | null;
}

export interface ObtainiumExport {
  apps: Array<{
    id: string;
    url: string;
    author: string;
    name: string;
    installedVersion: string;
    latestVersion: string;
    apkUrls: string;
    preferredApkIndex: number;
    additionalSettings: string;
  }>;
}

export type PersonalityKind = "manga" | "classic";
export type MangaPaper = "day" | "night" | "nord";
export type ClassicMode = "light" | "dark" | "amoled";
export type AccentId = "crimson" | "cobalt" | "sun" | "frost" | "mono";
export type MotionLevel = "none" | "subtle" | "full";

export interface ThemePreferences {
  personality: PersonalityKind;
  mangaPaper: MangaPaper;
  classicMode: ClassicMode;
  accent: AccentId;
  motion: MotionLevel;
}

export interface WhatsNewEntry {
  versionCode: number;
  versionName: string;
  releaseDate: string;
  showAsSheet: boolean;
  sections: Array<{
    type: string;
    bullets: string[];
  }>;
}

export interface LicenseEntry {
  name: string;
  license: string;
  url: string;
}
