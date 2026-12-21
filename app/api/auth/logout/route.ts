import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const out = NextResponse.json({ ok: true });
  clearSessionCookie(out);
  out.headers.set("Cache-Control", "no-store");
  return out;
}
