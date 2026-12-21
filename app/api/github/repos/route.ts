import { NextRequest, NextResponse } from "next/server";
import {
  githubApiHeaders,
  requireSession,
} from "@/lib/github-user";

export const dynamic = "force-dynamic";

interface RawUserRepo {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  fork: boolean;
  archived: boolean;
  disabled?: boolean;
  description: string | null;
  html_url: string;
  homepage: string | null;
  default_branch?: string;
  language: string | null;
  stargazers_count?: number;
  forks_count?: number;
  pushed_at?: string | null;
  updated_at?: string | null;
  owner?: { login?: string };
  permissions?: { admin?: boolean; maintain?: boolean; push?: boolean; triage?: boolean; pull?: boolean };
}

export async function GET(req: NextRequest) {
  const session = requireSession(req);
  if (!session) {
    return NextResponse.json(
      { error: "Sign in with GitHub to view your projects." },
      { status: 401 },
    );
  }

  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, Math.min(20, Number(sp.get("page") || "1") || 1));
  const perPage = Math.max(1, Math.min(50, Number(sp.get("per_page") || "30") || 30));
  const visibility = sp.get("visibility") === "public" ? "public" : "all";

  const qs = new URLSearchParams({
    affiliation: "owner,collaborator,organization_member",
    sort: "updated",
    direction: "desc",
    per_page: String(perPage),
    page: String(page),
    visibility,
  });

  try {
    const res = await fetch(`https://api.github.com/user/repos?${qs.toString()}`, {
      headers: githubApiHeaders(session.token),
      cache: "no-store",
    });

    if (res.status === 401) {
      return NextResponse.json(
        { error: "GitHub session expired. Sign in again." },
        { status: 401 },
      );
    }
    if (res.status === 403) {
      const remaining = res.headers.get("x-ratelimit-remaining");
      return NextResponse.json(
        {
          error:
            remaining === "0"
              ? "GitHub API rate limit reached. Try again shortly."
              : "GitHub denied access to your repositories. Sign in again with repo access.",
        },
        { status: res.status === 403 && remaining !== "0" ? 403 : 429 },
      );
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: `GitHub returned status ${res.status} while listing repositories.` },
        { status: 502 },
      );
    }

    const raw = (await res.json()) as RawUserRepo[];
    const items = (Array.isArray(raw) ? raw : []).map((repo) => {
      const perms = repo.permissions || {};
      const canWrite = Boolean(perms.admin || perms.maintain || perms.push);
      const privateRepo = Boolean(repo.private);
      const archived = Boolean(repo.archived || repo.disabled);
      return {
        id: repo.id,
        name: repo.name,
        fullName: repo.full_name,
        owner: repo.owner?.login || repo.full_name.split("/")[0] || "",
        description: repo.description ?? null,
        htmlUrl: repo.html_url,
        homepage: repo.homepage?.trim() || null,
        defaultBranch: repo.default_branch || "main",
        language: repo.language ?? null,
        stargazersCount: repo.stargazers_count ?? 0,
        forksCount: repo.forks_count ?? 0,
        pushedAt: repo.pushed_at ?? null,
        updatedAt: repo.updated_at ?? null,
        private: privateRepo,
        fork: Boolean(repo.fork),
        archived,
        canWrite,
        canDeploy: canWrite && !privateRepo && !archived,
        deployBlockedReason: privateRepo
          ? "Private repositories are not supported by the public build runner yet."
          : archived
            ? "Archived repositories cannot be deployed."
            : !canWrite
              ? "You need push access to deploy this repository."
              : null,
      };
    });

    const link = res.headers.get("link") || "";
    const hasMore = /rel="next"/.test(link);

    return NextResponse.json(
      { items, page, hasMore },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to reach GitHub while listing repositories." },
      { status: 502 },
    );
  }
}
