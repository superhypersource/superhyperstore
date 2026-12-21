import { NextRequest, NextResponse } from "next/server";
import {
  FLOW_TTL_MS,
  getGithubClientId,
  writeDeviceFlow,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

interface GithubDeviceCodeResponse {
  device_code?: string;
  user_code?: string;
  verification_uri?: string;
  verification_uri_complete?: string;
  expires_in?: number;
  interval?: number;
  error?: string;
  error_description?: string;
}

export async function POST(_req: NextRequest) {
  const clientId = getGithubClientId();
  if (!clientId) {
    return NextResponse.json(
      { error: "GitHub login is not configured (missing GITHUB_CLIENT_ID)." },
      { status: 503 },
    );
  }

  try {
    const res = await fetch("https://github.com/login/device/code", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "SuperHyperStore-Web/1.9.4",
      },
      body: new URLSearchParams({
        client_id: clientId,
        scope: "read:user public_repo",
      }).toString(),
      cache: "no-store",
    });

    const data = (await res.json().catch(() => ({}))) as GithubDeviceCodeResponse;

    if (!res.ok || !data.device_code || !data.user_code) {
      return NextResponse.json(
        {
          error:
            data.error_description ||
            data.error ||
            `GitHub device flow could not start (status ${res.status}).`,
        },
        { status: 502 },
      );
    }

    const expiresIn = Math.max(60, Number(data.expires_in) || 900);
    const interval = Math.max(5, Number(data.interval) || 5);
    const flowExp = Math.min(Date.now() + expiresIn * 1000, Date.now() + FLOW_TTL_MS + 15_000);

    const out = NextResponse.json({
      userCode: data.user_code,
      verificationUri: data.verification_uri || "https://github.com/login/device",
      verificationUriComplete:
        data.verification_uri_complete ||
        `${data.verification_uri || "https://github.com/login/device"}?user_code=${encodeURIComponent(
          data.user_code,
        )}`,
      expiresIn,
      interval,
    });
    writeDeviceFlow(out, {
      deviceCode: data.device_code,
      clientId,
      intervalSec: interval,
      exp: flowExp,
    });
    out.headers.set("Cache-Control", "no-store");
    return out;
  } catch {
    return NextResponse.json(
      { error: "Unable to reach GitHub to start sign-in." },
      { status: 502 },
    );
  }
}
