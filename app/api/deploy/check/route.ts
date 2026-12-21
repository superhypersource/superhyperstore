import { NextRequest, NextResponse } from "next/server";
import {
  githubApiHeaders,
  normalizeRepoFullName,
  requireSession,
} from "@/lib/github-user";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RawRelease {
  tag_name?: string;
  name?: string;
  html_url?: string;
  published_at?: string | null;
  prerelease?: boolean;
  draft?: boolean;
  assets?: Array<{
    name?: string;
    size?: number;
    browser_download_url?: string;
    digest?: string | null;
  }>;
}

export async function GET(req: NextRequest) {
  const session = requireSession(req);
  if (!session) {
    return NextResponse.json(
      { error: "Sign in with GitHub to inspect releases." },
      { status: 401 },
    );
  }

  const repo = normalizeRepoFullName(req.nextUrl.searchParams.get("repo") || "");
  if (!repo) {
    return NextResponse.json({ error: "Invalid repository name." }, { status: 400 });
  }
  const [owner, name] = repo.split("/");

  try {
    const res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/releases?per_page=30`,
      {
        headers: githubApiHeaders(session.token),
        cache: "no-store",
      },
    );
    if (res.status === 404) {
      return NextResponse.json({ found: false, repo, apkAssets: [] });
    }
    if (res.status === 403) {
      const remaining = res.headers.get("x-ratelimit-remaining");
      if (remaining === "0") {
        return NextResponse.json(
          { error: "GitHub API rate limit reached. Try again shortly." },
          { status: 429 },
        );
      }
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: `GitHub returned status ${res.status} while reading releases.` },
        { status: 502 },
      );
    }

    const releases = (await res.json()) as RawRelease[];
    const apkAssets: Array<{
      tagName: string;
      releaseName: string | null;
      releaseUrl: string;
      publishedAt: string | null;
      assetName: string;
      size: number;
      downloadUrl: string;
      digest: string | null;
    }> = [];

    for (const release of Array.isArray(releases) ? releases : []) {
      if (release.draft) continue;
      for (const asset of release.assets || []) {
        if (
          typeof asset.name === "string" &&
          asset.name.toLowerCase().endsWith(".apk") &&
          asset.browser_download_url
        ) {
          apkAssets.push({
            tagName: release.tag_name || "",
            releaseName: release.name ?? null,
            releaseUrl: release.html_url || "",
            publishedAt: release.published_at ?? null,
            assetName: asset.name,
            size: typeof asset.size === "number" ? asset.size : 0,
            downloadUrl: asset.browser_download_url,
            digest: asset.digest ?? null,
          });
          if (apkAssets.length >= 12) break;
        }
      }
      if (apkAssets.length >= 12) break;
    }

    return NextResponse.json(
      {
        found: true,
        repo,
        apkAssets,
        checkedReleases: Array.isArray(releases) ? releases.length : 0,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to reach GitHub to read releases." },
      { status: 502 },
    );
  }
}
