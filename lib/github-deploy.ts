const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /\.localhost$/i,
  /\.local$/i,
  /^127\./,
  /^0\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^\[?::1\]?$/,
];

export function sanitizeSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24)
    .replace(/-+$/g, "");
  return slug || "app";
}

export function sanitizeAppName(value: string, fallback: string): string {
  const cleaned = value
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[<>"'`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 48);
  return cleaned || fallback.slice(0, 48);
}

export function validateStartUrl(
  value: unknown,
): { ok: true; url: string } | { ok: false; error: string } {
  if (typeof value !== "string") {
    return { ok: false, error: "Enter the web URL or GitHub Pages URL for your project." };
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) {
    return { ok: false, error: "Enter a valid project URL (max 500 characters)." };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "That project URL is not a valid URL." };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, error: "Only http:// and https:// URLs can be wrapped." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "URLs with embedded credentials are not allowed." };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(host))) {
    return { ok: false, error: "Local and private network URLs cannot be deployed." };
  }
  if (parsed.protocol === "http:" && !/^[\d.]+$/.test(host)) {
    return { ok: false, error: "Use an https:// URL for public projects." };
  }
  return { ok: true, url: parsed.toString() };
}

export function isValidDeployTag(tag: string): boolean {
  return /^webapk-[a-z0-9-]{1,28}-\d+$/.test(tag);
}

export interface DeployRunSummary {
  id: number;
  runNumber: number;
  status: string;
  conclusion: string | null;
  htmlUrl: string;
  createdAt: string;
  updatedAt?: string;
  displayTitle?: string;
}

interface RawWorkflowRun {
  id: number;
  run_number?: number;
  status?: string;
  conclusion?: string | null;
  html_url?: string;
  created_at?: string;
  updated_at?: string;
  display_title?: string;
  name?: string;
  path?: string;
  event?: string;
}

export function mapWorkflowRun(raw: RawWorkflowRun): DeployRunSummary {
  return {
    id: raw.id,
    runNumber: raw.run_number ?? 0,
    status: raw.status || "queued",
    conclusion: raw.conclusion ?? null,
    htmlUrl: raw.html_url || `https://github.com/superhypersource/superhyperstore/actions/runs/${raw.id}`,
    createdAt: raw.created_at || new Date().toISOString(),
    updatedAt: raw.updated_at,
    displayTitle: raw.display_title || raw.name,
  };
}
