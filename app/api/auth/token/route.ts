import { NextRequest, NextResponse } from "next/server";
import { SESSION_TTL_MS, publicUser, writeSession } from "@/lib/auth";
import { fetchGithubUser } from "@/lib/github-user";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: { token?: unknown };
  try {
    body = (await req.json()) as { token?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (token.length < 20 || token.length > 400 || /\s/.test(token)) {
    return NextResponse.json(
      { error: "Enter a valid GitHub personal access token." },
      { status: 400 },
    );
  }

  const result = await fetchGithubUser(token);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  const out = NextResponse.json({
    authenticated: true,
    user: publicUser(result.user),
    scopes: result.scopes,
  });
  writeSession(out, {
    user: result.user,
    token,
    exp: Date.now() + SESSION_TTL_MS,
  });
  out.headers.set("Cache-Control", "no-store");
  return out;
}
