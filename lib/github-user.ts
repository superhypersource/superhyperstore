import type { NextRequest } from "next/server";
import { readSession, type AuthSession, type SessionUser } from "./auth";

export const DEPLOY_REPO_OWNER = "superhypersource";
export const DEPLOY_REPO_NAME = "superhyperstore";
export const DEPLOY_WORKFLOW_FILE = "deploy-web-apk.yml";
export const DEPLOY_WORKFLOW_PATH = ".github/workflows/deploy-web-apk.yml";

export function githubApiHeaders(token: string): Record<string, string> {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "SuperHyperStore-Web/1.9.4",
  };
}

export function requireSession(req: NextRequest): AuthSession | null {
  return readSession(req);
}

export function serverDeployToken(): string | null {
  const token =
    process.env.DEPLOY_GITHUB_TOKEN?.trim() || process.env.GITHUB_TOKEN?.trim() || "";
  return token || null;
}

export function normalizeRepoFullName(value: string): string | null {
  const trimmed = value.trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(trimmed)) return null;
  const [owner, repo] = trimmed.split("/");
  if (owner === "." || owner === ".." || repo === "." || repo === "..") return null;
  if (owner.length > 100 || repo.length > 120) return null;
  return `${owner}/${repo}`;
}

export type FetchGithubUserResult =
  | { ok: true; user: SessionUser; scopes: string[] }
  | { ok: false; status: number; error: string };

export async function fetchGithubUser(token: string): Promise<FetchGithubUserResult> {
  try {
    const res = await fetch("https://api.github.com/user", {
      headers: githubApiHeaders(token),
      cache: "no-store",
    });
    if (!res.ok) {
      const remaining = res.headers.get("x-ratelimit-remaining");
      if (res.status === 401) {
        return { ok: false, status: 401, error: "GitHub rejected the token." };
      }
      if (res.status === 403 && remaining === "0") {
        return {
          ok: false,
          status: 429,
          error: "GitHub API rate limit reached. Try again shortly.",
        };
      }
      return {
        ok: false,
        status: res.status === 403 ? 403 : 502,
        error: `GitHub user lookup failed (status ${res.status}).`,
      };
    }
    const data = (await res.json()) as {
      login?: string;
      name?: string | null;
      avatar_url?: string;
      html_url?: string;
    };
    if (!data.login) {
      return { ok: false, status: 502, error: "GitHub returned an incomplete user profile." };
    }
    const scopesHeader = res.headers.get("x-oauth-scopes") || "";
    const scopes = scopesHeader
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      ok: true,
      user: {
        login: data.login,
        name: data.name ?? null,
        avatarUrl: data.avatar_url ?? "",
        htmlUrl: data.html_url ?? `https://github.com/${data.login}`,
      },
      scopes,
    };
  } catch {
    return { ok: false, status: 502, error: "Unable to reach GitHub." };
  }
}
