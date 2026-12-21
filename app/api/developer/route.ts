import { NextRequest, NextResponse } from "next/server";
import {
  BACKEND_BASE_URL,
  isValidSegment,
  mapBackendRepo,
  serverBackendHeaders,
  serverGithubHeaders,
  type RawBackendRepo,
} from "@/lib/server-api";
import type { DeveloperProfile } from "@/lib/types";

export async function GET(req: NextRequest) {
  const username = (req.nextUrl.searchParams.get("username") || "").trim();
  if (!isValidSegment(username)) {
    return NextResponse.json({ error: "Invalid username." }, { status: 400 });
  }

  try {
    const [userRes, reposRes] = await Promise.allSettled([
      fetch(`${BACKEND_BASE_URL}/user/${encodeURIComponent(username)}`, {
        headers: serverBackendHeaders(),
        next: { revalidate: 300 },
      }),
      fetch(
        `${BACKEND_BASE_URL}/users/${encodeURIComponent(username)}/repos?page=1&per_page=30&sort=updated`,
        { headers: serverBackendHeaders(), next: { revalidate: 300 } },
      ),
    ]);

    let rawUser: Record<string, unknown> | null = null;
    if (userRes.status === "fulfilled" && userRes.value.ok) {
      rawUser = (await userRes.value.json()) as Record<string, unknown>;
    } else {
      const ghUser = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}`,
        { headers: serverGithubHeaders(), next: { revalidate: 300 } },
      );
      if (ghUser.ok) {
        rawUser = (await ghUser.json()) as Record<string, unknown>;
      }
    }

    if (!rawUser) {
      return NextResponse.json({ error: "Developer not found." }, { status: 404 });
    }

    let rawRepos: RawBackendRepo[] = [];
    if (reposRes.status === "fulfilled" && reposRes.value.ok) {
      const list = await reposRes.value.json();
      rawRepos = Array.isArray(list) ? list : [];
    } else {
      const ghRepos = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=30&sort=updated`,
        { headers: serverGithubHeaders(), next: { revalidate: 300 } },
      );
      if (ghRepos.ok) {
        const list = await ghRepos.json();
        rawRepos = Array.isArray(list) ? list : [];
      }
    }

    const profile: DeveloperProfile = {
      login: String(rawUser.login ?? username),
      name: (rawUser.name ?? null) as string | null,
      avatarUrl: String(rawUser.avatarUrl ?? rawUser.avatar_url ?? ""),
      htmlUrl: String(rawUser.htmlUrl ?? rawUser.html_url ?? `https://github.com/${username}`),
      bio: (rawUser.bio ?? null) as string | null,
      company: (rawUser.company ?? null) as string | null,
      location: (rawUser.location ?? null) as string | null,
      blog: (rawUser.blog ?? null) as string | null,
      publicRepos: Number(rawUser.publicRepos ?? rawUser.public_repos ?? 0),
      followers: Number(rawUser.followers ?? 0),
      following: Number(rawUser.following ?? 0),
    };

    return NextResponse.json({
      profile,
      repos: rawRepos.map((r) => mapBackendRepo(r)),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load developer profile." },
      { status: 502 },
    );
  }
}
