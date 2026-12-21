"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Github,
  KeyRound,
  Loader2,
  LogOut,
  Rocket,
  ShieldCheck,
} from "lucide-react";

interface SessionUser {
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
}

interface AuthSessionResponse {
  authenticated: boolean;
  user?: SessionUser;
  expiresAt?: number;
}

interface AuthConfig {
  githubClientId: string;
  oauthConfigured: boolean;
  patEnabled: boolean;
  persistentSecret: boolean;
}

interface DeviceFlowState {
  userCode: string;
  verificationUri: string;
  verificationUriComplete: string;
  expiresIn: number;
  interval: number;
}

function safeNextPath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/deploy";
  return value;
}

export function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));

  const [checking, setChecking] = useState(true);
  const [session, setSession] = useState<SessionUser | null>(null);
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [flow, setFlow] = useState<DeviceFlowState | null>(null);
  const [flowStatus, setFlowStatus] = useState<"idle" | "waiting" | "polling" | "authorized">("idle");
  const [copied, setCopied] = useState(false);

  const [pat, setPat] = useState("");
  const [patBusy, setPatBusy] = useState(false);
  const [patError, setPatError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [sessionRes, configRes] = await Promise.all([
          fetch("/api/auth/session", { cache: "no-store" }),
          fetch("/api/auth/config", { cache: "no-store" }),
        ]);
        const sessionData = (await sessionRes.json().catch(() => ({}))) as AuthSessionResponse;
        const configData = (await configRes.json().catch(() => null)) as AuthConfig | null;
        if (cancelled) return;
        if (sessionData.authenticated && sessionData.user) {
          setSession(sessionData.user);
        }
        if (configData) setConfig(configData);
      } catch {
        if (!cancelled) setError("Could not reach the SuperHyperStore sign-in service.");
      } finally {
        if (!cancelled) setChecking(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Poll GitHub device flow from the browser. The device_code itself stays in
  // an encrypted httpOnly cookie and is never exposed to client JavaScript.
  useEffect(() => {
    if (!flow || flowStatus === "authorized") return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let intervalMs = Math.max(5000, flow.interval * 1000);
    const deadline = Date.now() + flow.expiresIn * 1000;

    const poll = async () => {
      if (cancelled) return;
      if (Date.now() > deadline) {
        setFlow(null);
        setFlowStatus("idle");
        setError("The GitHub sign-in code expired. Start again to get a fresh code.");
        return;
      }
      try {
        const res = await fetch("/api/auth/device/poll", {
          method: "POST",
          cache: "no-store",
        });
        const data = (await res.json().catch(() => ({}))) as {
          status?: string;
          error?: string;
          intervalSec?: number;
          user?: SessionUser;
        };
        if (cancelled) return;
        if (data.status === "pending") {
          setFlowStatus("polling");
          timer = setTimeout(poll, intervalMs);
          return;
        }
        if (data.status === "slow_down") {
          intervalMs = Math.max(5000, (data.intervalSec || 10) * 1000);
          setFlowStatus("polling");
          timer = setTimeout(poll, intervalMs);
          return;
        }
        if (data.status === "authorized" && data.user) {
          setFlowStatus("authorized");
          setSession(data.user);
          setFlow(null);
          router.push(next);
          router.refresh();
          return;
        }
        setFlow(null);
        setFlowStatus("idle");
        setError(data.error || "GitHub sign-in did not complete. Try again.");
      } catch {
        if (!cancelled) {
          timer = setTimeout(poll, Math.max(5000, intervalMs));
        }
      }
    };

    timer = setTimeout(poll, intervalMs);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow?.userCode]);

  const startGithubLogin = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/device/start", { method: "POST", cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as Partial<DeviceFlowState> & {
        error?: string;
      };
      if (!res.ok || !data.userCode || !data.verificationUriComplete) {
        setError(data.error || "GitHub sign-in is unavailable right now.");
        return;
      }
      setFlow({
        userCode: data.userCode,
        verificationUri: data.verificationUri || "https://github.com/login/device",
        verificationUriComplete: data.verificationUriComplete,
        expiresIn: data.expiresIn || 900,
        interval: data.interval || 5,
      });
      setFlowStatus("waiting");
      window.open(data.verificationUriComplete, "_blank", "noopener,noreferrer");
    } catch {
      setError("Could not reach the sign-in service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    if (!flow) return;
    try {
      await navigator.clipboard.writeText(flow.userCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be blocked; the code stays visible for manual copy.
    }
  };

  const signInWithPat = async (e: React.FormEvent) => {
    e.preventDefault();
    setPatError(null);
    const token = pat.trim();
    if (!token) {
      setPatError("Paste a GitHub personal access token first.");
      return;
    }
    setPatBusy(true);
    try {
      const res = await fetch("/api/auth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as {
        authenticated?: boolean;
        user?: SessionUser;
        error?: string;
      };
      if (!res.ok || !data.authenticated || !data.user) {
        setPatError(data.error || "GitHub rejected that token.");
        return;
      }
      setSession(data.user);
      setPat("");
      router.push(next);
      router.refresh();
    } catch {
      setPatError("Could not reach the sign-in service. Try again.");
    } finally {
      setPatBusy(false);
    }
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setSession(null);
    setFlow(null);
    setFlowStatus("idle");
    router.refresh();
  };

  if (checking) {
    return (
      <div className="shs-panel-flat p-8 flex items-center justify-center gap-2 text-sm" style={{ color: "var(--fg-muted)" }}>
        <Loader2 className="w-4 h-4 animate-spin" />
        Checking GitHub session...
      </div>
    );
  }

  if (session) {
    return (
      <div className="space-y-5 max-w-2xl">
        <section className="shs-panel p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            <ShieldCheck className="w-4 h-4" style={{ color: "var(--primary)" }} />
            Signed in with GitHub
          </div>
          <div className="flex items-center gap-4">
            {session.avatarUrl ? (
              <img
                src={session.avatarUrl}
                alt={session.login}
                className="w-14 h-14 object-cover"
                style={{
                  borderRadius: "var(--radius-control)",
                  border: "1px solid var(--outline)",
                }}
              />
            ) : (
              <div
                className="w-14 h-14 flex items-center justify-center font-display text-xl"
                style={{
                  backgroundColor: "var(--surface-well)",
                  borderRadius: "var(--radius-control)",
                  border: "1px solid var(--outline)",
                }}
              >
                {session.login.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="font-display text-xl leading-tight truncate">
                {session.name || session.login}
              </div>
              <a
                href={session.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm inline-flex items-center gap-1"
                style={{ color: "var(--primary)" }}
              >
                @{session.login}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <p className="text-sm" style={{ color: "var(--fg-muted)" }}>
            Your GitHub session is encrypted in an httpOnly cookie. SuperHyperStore uses it to
            list your repositories and verify you can deploy them.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Link
              href={next}
              className="shs-btn-primary h-10 px-4 inline-flex items-center gap-2 text-sm font-semibold"
            >
              <Rocket className="w-4 h-4" />
              Continue to Deploy
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={logout}
              className="shs-btn-secondary h-10 px-4 inline-flex items-center gap-2 text-sm font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <section className="shs-panel p-5 sm:p-6 space-y-4 lg:col-span-2">
        <div className="flex items-start gap-3">
          <div
            className="w-11 h-11 flex items-center justify-center shrink-0"
            style={{
              backgroundColor: "var(--primary)",
              color: "var(--on-primary)",
              borderRadius: "var(--radius-control)",
            }}
          >
            <Github className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl leading-tight">Sign in with GitHub</h2>
            <p className="text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
              One click opens GitHub&apos;s device login. Enter the short code and approve the
              public repository scope. No password ever touches SuperHyperStore.
            </p>
          </div>
        </div>

        {error && (
          <div
            className="p-3 text-sm flex items-start gap-2"
            style={{
              color: "var(--error)",
              backgroundColor: "color-mix(in srgb, var(--error) 8%, transparent)",
              borderRadius: "var(--radius-control)",
              border: "1px solid color-mix(in srgb, var(--error) 30%, transparent)",
            }}
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!flow ? (
          <button
            type="button"
            onClick={startGithubLogin}
            disabled={busy || !config?.oauthConfigured}
            className="shs-btn-primary h-11 px-5 inline-flex items-center gap-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Github className="w-4 h-4" />}
            {busy ? "Starting GitHub login..." : "Continue with GitHub"}
          </button>
        ) : (
          <div className="space-y-4">
            <div
              className="p-4 flex flex-col sm:flex-row sm:items-center gap-4"
              style={{
                backgroundColor: "var(--surface-well)",
                borderRadius: "var(--radius-control)",
                border: "1px solid var(--outline)",
              }}
            >
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                  1. Copy this device code
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <code className="font-mono-code text-2xl sm:text-3xl font-bold tracking-[0.18em]">
                    {flow.userCode}
                  </code>
                  <button
                    type="button"
                    onClick={copyCode}
                    className="shs-btn-secondary w-9 h-9 inline-flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="Copy device code"
                  >
                    {copied ? (
                      <Check className="w-4 h-4" style={{ color: "var(--primary)" }} />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
              <a
                href={flow.verificationUriComplete}
                target="_blank"
                rel="noreferrer"
                className="shs-btn-primary h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold shrink-0"
              >
                Open GitHub
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="flex items-center gap-2 text-sm" style={{ color: "var(--fg-muted)" }}>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              {flowStatus === "authorized"
                ? "Authorized! Redirecting..."
                : "Waiting for you to approve the code on GitHub. This page updates automatically."}
            </div>

            <div className="flex flex-wrap gap-2 text-xs" style={{ color: "var(--fg-muted)" }}>
              <span>Code expires in about {Math.ceil(flow.expiresIn / 60)} minutes.</span>
              <button
                type="button"
                onClick={() => {
                  setFlow(null);
                  setFlowStatus("idle");
                  setError(null);
                }}
                className="underline cursor-pointer"
                style={{ color: "var(--primary)" }}
              >
                Start over
              </button>
            </div>
          </div>
        )}

        <details
          className="pt-3"
          style={{ borderTop: "1px solid var(--divider)" }}
        >
          <summary className="text-sm font-semibold cursor-pointer inline-flex items-center gap-1.5">
            <KeyRound className="w-4 h-4" />
            Use a personal access token instead
          </summary>
          <form onSubmit={signInWithPat} className="space-y-3 pt-3">
            <p className="text-xs" style={{ color: "var(--fg-muted)" }}>
              Create a fine-grained or classic token with <code>read:user</code> and{" "}
              <code>public_repo</code> (add <code>repo</code> if you want to see private
              repositories). The token is validated with GitHub and stored only in your encrypted
              session cookie.
            </p>
            <input
              type="password"
              value={pat}
              onChange={(e) => setPat(e.target.value)}
              placeholder="ghp_... or github_pat_..."
              autoComplete="off"
              className="shs-input w-full h-10 px-3 text-sm font-mono-code"
            />
            {patError && (
              <div className="text-sm" style={{ color: "var(--error)" }}>
                {patError}
              </div>
            )}
            <button
              type="submit"
              disabled={patBusy}
              className="shs-btn-secondary h-10 px-4 inline-flex items-center gap-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {patBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              {patBusy ? "Validating token..." : "Sign in with token"}
            </button>
          </form>
        </details>
      </section>

      <aside className="shs-panel p-5 space-y-3 text-sm">
        <h3 className="font-display text-lg">What you unlock</h3>
        <ul className="space-y-2.5" style={{ color: "var(--fg-muted)" }}>
          {[
            "List your public GitHub repositories",
            "Verify push access before every deploy",
            "Wrap your project site into an installable Android APK",
            "Track build progress and download signed preview APKs",
            "Discover live GitHub trending projects in the store",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs pt-2" style={{ color: "var(--fg-muted)", borderTop: "1px solid var(--divider)" }}>
          Already building on GitHub? Repositories with an <code>.apk</code> release asset can be
          installed from their SuperHyperStore app page without wrapping.
        </p>
      </aside>
    </div>
  );
}
