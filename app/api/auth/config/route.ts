import { NextResponse } from "next/server";
import { getAuthConfig } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getAuthConfig(), {
    headers: { "Cache-Control": "no-store" },
  });
}
