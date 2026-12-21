import { NextRequest, NextResponse } from "next/server";
import { publicUser, readSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = readSession(req);
  if (!session) {
    return NextResponse.json(
      { authenticated: false },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json(
    {
      authenticated: true,
      user: publicUser(session.user),
      expiresAt: session.exp,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
