import { NextRequest, NextResponse } from "next/server";
import { BUNDLED_MIRRORS } from "@/lib/mirrors";

const PROBE_URLS: Record<string, string> = {
  direct: "https://github.com/superhypersource/superhyperstore",
  fastly_jsdelivr:
    "https://fastly.jsdelivr.net/gh/superhypersource/superhyperstore@main/README.md",
  ghfast_top: "https://ghfast.top/",
  gh_proxy_com: "https://gh-proxy.com/",
  moeyy_xyz: "https://github.moeyy.xyz/",
  ghps_cc: "https://ghps.cc/",
  gh_99988866_xyz: "https://gh.api.99988866.xyz/",
};

export async function GET() {
  return NextResponse.json({ mirrors: BUNDLED_MIRRORS });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { mirrorId?: string };
    const mirrorId = body.mirrorId ?? "";
    const targetUrl = PROBE_URLS[mirrorId];
    if (!targetUrl) {
      return NextResponse.json({ error: "Unknown mirror ID." }, { status: 400 });
    }

    const start = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(targetUrl, {
        method: "HEAD",
        signal: controller.signal,
        redirect: "manual",
      });
      const latencyMs = Date.now() - start;
      const reachable = res.status < 500;
      return NextResponse.json({
        mirrorId,
        status: reachable ? "REACHABLE" : "UNREACHABLE",
        latencyMs: reachable ? latencyMs : null,
        httpStatus: res.status,
      });
    } catch {
      return NextResponse.json({
        mirrorId,
        status: "UNREACHABLE",
        latencyMs: null,
      });
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
