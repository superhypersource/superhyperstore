import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_TTL_MS,
  clearDeviceFlowCookie,
  publicUser,
  readDeviceFlow,
  writeDeviceFlow,
  writeSession,
} from "@/lib/auth";
import { fetchGithubUser } from "@/lib/github-user";

export const dynamic = "force-dynamic";

interface GithubTokenResponse {
  access_token?: string;
  token_type?: string;
  scope?: string;
  error?: string;
  error_description?: string;
  interval?: number;
}

export async function POST(req: NextRequest) {
  const flow = readDeviceFlow(req);
  if (!flow) {
    return NextResponse.json(
      { status: "expired", error: "Sign-in request expired. Start GitHub sign-in again." },
      { status: 400 },
    );
  }

  try {
    const res = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "SuperHyperStore-Web/1.9.4",
      },
      body: new URLSearchParams({
        client_id: flow.clientId,
        device_code: flow.deviceCode,
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      }).toString(),
      cache: "no-store",
    });

    const data = (await res.json().catch(() => ({}))) as GithubTokenResponse;
    const errorCode = (data.error || "").toLowerCase();

    if (errorCode === "authorization_pending") {
      return NextResponse.json({ status: "pending" }, { status: 202 });
    }

    if (errorCode === "slow_down") {
      const nextInterval = Math.min(
        60,
        Math.max(flow.intervalSec + 5, Number(data.interval) || 0),
      );
      const out = NextResponse.json(
        { status: "slow_down", intervalSec: nextInterval },
        { status: 202 },
      );
      writeDeviceFlow(out, { ...flow, intervalSec: nextInterval });
      return out;
    }

    if (errorCode === "expired_token") {
      const out = NextResponse.json(
        { status: "expired", error: "The GitHub code expired. Start sign-in again." },
        { status: 400 },
      );
      clearDeviceFlowCookie(out);
      return out;
    }

    if (errorCode === "access_denied") {
      const out = NextResponse.json(
        { status: "denied", error: "GitHub authorization was denied." },
        { status: 403 },
      );
      clearDeviceFlowCookie(out);
      return out;
    }

    if (errorCode || !data.access_token) {
      const out = NextResponse.json(
        {
          status: "error",
          error:
            data.error_description ||
            errorCode ||
            "GitHub did not return an access token.",
        },
        { status: 400 },
      );
      clearDeviceFlowCookie(out);
      return out;
    }

    const token = data.access_token;
    const userResult = await fetchGithubUser(token);
    if (!userResult.ok) {
      const out = NextResponse.json(
        { status: "error", error: userResult.error },
        { status: userResult.status },
      );
      clearDeviceFlowCookie(out);
      return out;
    }

    const out = NextResponse.json({
      status: "authorized",
      user: publicUser(userResult.user),
      scope: data.scope || "",
    });
    writeSession(out, {
      user: userResult.user,
      token,
      exp: Date.now() + SESSION_TTL_MS,
    });
    clearDeviceFlowCookie(out);
    out.headers.set("Cache-Control", "no-store");
    return out;
  } catch {
    return NextResponse.json(
      { status: "error", error: "Unable to reach GitHub while polling for sign-in." },
      { status: 502 },
    );
  }
}
