import type { DiscoveryPlatform } from "./types";

const alpineApkSignature =
  /(^|[^a-z0-9])(linux|amd64|386|armhf|armel|armv7l|armv6l|arm32|riscv64|riscv|s390x|ppc64le|ppc64|powerpc|mips64|mips|loong64|loongarch|sparc64|sparc)([^a-z0-9]|$)/;

export function isAndroidApk(assetName: string): boolean {
  const lower = assetName.toLowerCase();
  if (!lower.endsWith(".apk")) return false;
  return !alpineApkSignature.test(lower);
}

export function assetPlatformOf(assetName: string): DiscoveryPlatform | null {
  const lower = assetName.toLowerCase();
  if (lower.endsWith(".apk")) {
    return isAndroidApk(assetName) ? "Android" : "Linux";
  }
  if (lower.endsWith(".ipa")) return "Ios";
  if (lower.endsWith(".exe") || lower.endsWith(".msi")) return "Windows";
  if (lower.endsWith(".dmg") || lower.endsWith(".pkg")) return "Macos";
  if (
    lower.endsWith(".deb") ||
    lower.endsWith(".rpm") ||
    lower.endsWith(".appimage") ||
    lower.endsWith(".pkg.tar.zst") ||
    lower.endsWith(".snap") ||
    lower.endsWith(".flatpakref")
  ) {
    return "Linux";
  }
  return null;
}

const KNOWN_PRE_RELEASE_PREFIXES = [
  "alpha",
  "beta",
  "rc",
  "preview",
  "prerelease",
  "snapshot",
  "canary",
  "nightly",
  "rolling",
  "milestone",
  "ea",
  "dev",
  "pre",
];

const BUILD_VARIANT_LITERALS = new Set([
  "f",
  "m",
  "l",
  "r",
  "d",
  "x",
  "full",
  "mini",
  "minified",
  "lite",
  "release",
  "debug",
  "extended",
  "stable",
  "final",
  "prod",
  "production",
  "gms",
  "fdroid",
  "github",
  "store",
  "armv7",
  "armv8",
  "arm64",
  "armeabi",
  "x86",
  "x64",
  "x86_64",
  "universal",
  "android",
  "ios",
]);

const VERSION_WORD_PREFIX = /^(version|release|app|build|ver)\s*[-_/.]\s*/i;
const CALVER_HYPHEN_PATTERN = /^((?:19|20|21)\d{2})-(\d{1,2})-(\d{1,2})(?:[-.](.+))?$/;
const DATE_INTEGER_PATTERN = /^(?:19|20|21)\d{2}\d{2}\d{2}$/;
const DOTTED_CALVER_PATTERN = /^(?:19|20|21)\d{2}\.\d{1,2}\.\d{1,2}(?:\.\d+)?$/;
const COMMIT_HASH_PATTERN = /^[0-9a-f]{7,40}$/;
const ADJACENT_ALPHA_PATTERN = /\d[A-Za-z]/;
const M_DIGIT_TAIL_PATTERN = /^m\d+/i;
const DOTTED_DIGIT_PATTERN = /\d+(?:\.\d+)*(?:-[\w.]+)?/;
const PRE_RELEASE_MARKER_PATTERN =
  /\b(alpha|beta|rc|preview|prerelease|snapshot|canary|nightly|rolling|milestone|ea|dev|pre|m\d+)\d*\b/i;

function stripFullPrefix(version: string): string {
  const trimmed = version.trim().replace(/^refs\/tags\//, "").trim();
  const wordMatch = VERSION_WORD_PREFIX.exec(trimmed);
  const withoutWord = wordMatch
    ? trimmed.slice(wordMatch.index + wordMatch[0].length)
    : trimmed;
  return withoutWord.replace(/^[vV]/, "").trim();
}

function insertHyphenBeforeKnownMarker(s: string): string {
  const match = ADJACENT_ALPHA_PATTERN.exec(s);
  if (!match) return s;
  const letterStart = match.index + 1;
  const tail = s.slice(letterStart).toLowerCase();
  const isKnown =
    KNOWN_PRE_RELEASE_PREFIXES.some((p) => tail.startsWith(p)) ||
    M_DIGIT_TAIL_PATTERN.test(tail);
  if (!isKnown) return s;
  return `${s.slice(0, letterStart)}-${s.slice(letterStart)}`;
}

interface ParsedSemver {
  numbers: number[];
  preRelease: string | null;
}

function parseSemver(version: string): ParsedSemver | null {
  if (!version) return null;
  const idx = version.indexOf("-");
  const numPart = idx >= 0 ? version.slice(0, idx) : version;
  const preRelease =
    idx >= 0 && idx < version.length - 1 ? version.slice(idx + 1) : null;
  const parts = numPart.split(".");
  const numbers: number[] = [];
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    numbers.push(Number(part));
  }
  return numbers.length > 0 ? { numbers, preRelease } : null;
}

export function normalizeVersion(version?: string | null): string {
  if (!version || !version.trim()) return "";
  const cleaned = stripFullPrefix(version).split("+")[0];
  const calverMatch = CALVER_HYPHEN_PATTERN.exec(cleaned);
  const calver = calverMatch
    ? `${calverMatch[1]}.${calverMatch[2].padStart(2, "0")}.${calverMatch[3].padStart(2, "0")}${
        calverMatch[4] ? `-${calverMatch[4]}` : ""
      }`
    : cleaned;
  const separated = insertHyphenBeforeKnownMarker(calver);
  const parsed = parseSemver(separated);
  if (parsed) {
    const pre = parsed.preRelease;
    if (
      pre &&
      !pre.includes(".") &&
      !pre.includes("-") &&
      !KNOWN_PRE_RELEASE_PREFIXES.some((p) => pre.toLowerCase().startsWith(p)) &&
      !M_DIGIT_TAIL_PATTERN.test(pre.toLowerCase()) &&
      BUILD_VARIANT_LITERALS.has(pre.toLowerCase())
    ) {
      return parsed.numbers.join(".");
    }
    return separated;
  }
  const match = DOTTED_DIGIT_PATTERN.exec(separated);
  return match ? match[0] : separated;
}

function comparePreRelease(a: string, b: string): number {
  const ap = a.split(".");
  const bp = b.split(".");
  const len = Math.min(ap.length, bp.length);
  for (let i = 0; i < len; i++) {
    const aNum = /^\d+$/.test(ap[i]) ? Number(ap[i]) : null;
    const bNum = /^\d+$/.test(bp[i]) ? Number(bp[i]) : null;
    if (aNum !== null && bNum !== null && aNum !== bNum) return aNum - bNum;
    if (aNum !== null && bNum === null) return -1;
    if (aNum === null && bNum !== null) return 1;
    if (ap[i] !== bp[i]) return ap[i].localeCompare(bp[i]);
  }
  return ap.length - bp.length;
}

export function compareVersions(a?: string | null, b?: string | null): number {
  const na = normalizeVersion(a);
  const nb = normalizeVersion(b);
  if (na === nb) return 0;
  const pa = parseSemver(na);
  const pb = parseSemver(nb);
  if (pa && pb) {
    const maxLen = Math.max(pa.numbers.length, pb.numbers.length);
    for (let i = 0; i < maxLen; i++) {
      const ai = pa.numbers[i] ?? 0;
      const bi = pb.numbers[i] ?? 0;
      if (ai !== bi) return ai - bi;
    }
    if (pa.preRelease === null && pb.preRelease === null) return 0;
    if (pa.preRelease === null) return 1;
    if (pb.preRelease === null) return -1;
    return comparePreRelease(pa.preRelease, pb.preRelease);
  }
  return na.localeCompare(nb);
}

export function isVersionNewer(
  candidate?: string | null,
  current?: string | null,
): boolean {
  const nc = normalizeVersion(candidate);
  const cur = normalizeVersion(current);
  if (!nc || !cur || nc === cur) return false;
  return compareVersions(nc, cur) > 0;
}

export function isPreReleaseTag(tag?: string | null): boolean {
  if (!tag || !tag.trim()) return false;
  return PRE_RELEASE_MARKER_PATTERN.test(insertHyphenBeforeKnownMarker(tag));
}

export function preReleaseMarkerLabel(tag?: string | null): string | null {
  if (!tag || !tag.trim()) return null;
  const match = PRE_RELEASE_MARKER_PATTERN.exec(
    insertHyphenBeforeKnownMarker(tag),
  );
  if (!match) return null;
  const raw = (match[1] ?? "").toLowerCase();
  if (raw.startsWith("alpha")) return "Alpha";
  if (raw.startsWith("beta")) return "Beta";
  if (raw.startsWith("rc")) return "RC";
  if (raw === "preview") return "Preview";
  if (raw === "prerelease") return "Pre-release";
  if (raw === "snapshot") return "Snapshot";
  if (raw === "canary") return "Canary";
  if (raw === "nightly") return "Nightly";
  if (raw === "rolling") return "Rolling";
  if (raw === "milestone" || raw.startsWith("m")) return "Milestone";
  if (raw === "ea") return "Early Access";
  if (raw === "dev") return "Dev";
  if (raw === "pre") return "Pre";
  return null;
}

export type VersionScheme = "SemVer" | "CalVer" | "CommitHash" | "Unknown";

export function detectVersionScheme(version?: string | null): VersionScheme {
  if (!version || !version.trim()) return "Unknown";
  const cleaned = stripFullPrefix(version).split("+")[0];
  if (!cleaned) return "Unknown";
  if (CALVER_HYPHEN_PATTERN.test(cleaned)) return "CalVer";
  if (DATE_INTEGER_PATTERN.test(cleaned)) return "CalVer";
  if (DOTTED_CALVER_PATTERN.test(cleaned)) return "CalVer";
  if (parseSemver(insertHyphenBeforeKnownMarker(cleaned))) return "SemVer";
  if (COMMIT_HASH_PATTERN.test(cleaned)) return "CommitHash";
  return "Unknown";
}
