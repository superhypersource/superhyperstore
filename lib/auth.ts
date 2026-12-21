import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE = "shs_session";
export const FLOW_COOKIE = "shs_auth_flow";

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const FLOW_TTL_MS = 15 * 60 * 1000;

/** Built-in public OAuth App client id used by the SuperHyperStore Android app. */
export const DEFAULT_GITHUB_CLIENT_ID = "Ov23linTY28VFpFjFiI9";

export interface SessionUser {
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
}

export interface AuthSession {
  user: SessionUser;
  token: string;
  exp: number;
}

export interface DeviceFlowCookie {
  deviceCode: string;
  clientId: string;
  intervalSec: number;
  exp: number;
}

export interface PublicAuthConfig {
  githubClientId: string;
  oauthConfigured: boolean;
  patEnabled: boolean;
  persistentSecret: boolean;
}

export function getGithubClientId(): string {
  return (
    process.env.GITHUB_CLIENT_ID?.trim() ||
    process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID?.trim() ||
    DEFAULT_GITHUB_CLIENT_ID
  );
}

export function getAuthConfig(): PublicAuthConfig {
  return {
    githubClientId: getGithubClientId(),
    oauthConfigured: Boolean(getGithubClientId()),
    patEnabled: true,
    persistentSecret: hasPersistentAuthSecret(),
  };
}

export function hasPersistentAuthSecret(): boolean {
  return Boolean(
    (process.env.AUTH_SECRET?.trim() || process.env.GITHUB_SESSION_SECRET?.trim()) &&
      (process.env.AUTH_SECRET?.trim() || process.env.GITHUB_SESSION_SECRET?.trim())!
        .length >= 16,
  );
}

interface EphemeralAuthState {
  __shsEphemeralAuthKey?: Buffer;
  __shsAuthKeyWarned?: boolean;
}

function authKey(): Buffer {
  const secret =
    process.env.AUTH_SECRET?.trim() || process.env.GITHUB_SESSION_SECRET?.trim() || "";
  if (secret.length >= 16) {
    return createHash("sha256").update(secret).digest();
  }

  const state = globalThis as unknown as EphemeralAuthState;
  if (!state.__shsEphemeralAuthKey) {
    state.__shsEphemeralAuthKey = randomBytes(32);
  }
  if (!state.__shsAuthKeyWarned) {
    state.__shsAuthKeyWarned = true;
    console.warn(
      "[auth] AUTH_SECRET is not configured (min 16 chars). Using an ephemeral in-memory key; " +
        "GitHub sessions will be invalidated on restart and across serverless instances.",
    );
  }
  return state.__shsEphemeralAuthKey;
}

function cookieSecure(): boolean {
  return process.env.NODE_ENV === "production" && process.env.SHS_INSECURE_COOKIES !== "1";
}

function encryptPayload<T extends object>(payload: T): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", authKey(), iv);
  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function decryptPayload<T>(value: string): T | null {
  try {
    const raw = Buffer.from(value, "base64url");
    if (raw.length < 12 + 16 + 2) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", authKey(), iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
      "utf8",
    );
    return JSON.parse(plaintext) as T;
  } catch {
    return null;
  }
}

export function readSession(req: NextRequest): AuthSession | null {
  const raw = req.cookies.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const session = decryptPayload<AuthSession>(raw);
  if (
    !session ||
    !session.user?.login ||
    !session.token ||
    typeof session.exp !== "number" ||
    Date.now() > session.exp
  ) {
    return null;
  }
  return session;
}

export function writeSession(res: NextResponse, session: AuthSession): void {
  res.cookies.set(SESSION_COOKIE, encryptPayload(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: Math.max(60, Math.floor((session.exp - Date.now()) / 1000)),
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: 0,
  });
}

export function readDeviceFlow(req: NextRequest): DeviceFlowCookie | null {
  const raw = req.cookies.get(FLOW_COOKIE)?.value;
  if (!raw) return null;
  const flow = decryptPayload<DeviceFlowCookie>(raw);
  if (!flow || !flow.deviceCode || !flow.clientId || Date.now() > flow.exp) {
    return null;
  }
  return flow;
}

export function writeDeviceFlow(res: NextResponse, flow: DeviceFlowCookie): void {
  res.cookies.set(FLOW_COOKIE, encryptPayload(flow), {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: Math.max(60, Math.floor((flow.exp - Date.now()) / 1000)),
  });
}

export function clearDeviceFlowCookie(res: NextResponse): void {
  res.cookies.set(FLOW_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: 0,
  });
}

export function publicUser(user: SessionUser): SessionUser {
  return {
    login: user.login,
    name: user.name,
    avatarUrl: user.avatarUrl,
    htmlUrl: user.htmlUrl,
  };
}

export function authSecretHint(): string {
  return hasPersistentAuthSecret()
    ? "AUTH_SECRET configured"
    : "AUTH_SECRET missing; using ephemeral key";
}
