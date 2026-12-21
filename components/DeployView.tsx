"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Archive,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Github,
  Globe,
  Loader2,
  Lock,
  Package,
  RefreshCw,
  Rocket,
  Search,
  ShieldCheck,
  Smartphone,
  Star,
  XCircle,
} from "lucide-react";
import { formatBytes, formatCompactNumber, formatRelativeDate } from "@/lib/format";

interface SessionUser {
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
}

interface GhRepo {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  defaultBranch: string;
  language: string | null;
  stargazersCount: number;
  forksCount: number;
  pushedAt: string | null;
  updatedAt: string | null;
  private: boolean;
  fork: boolean;
  archived: boolean;
  canWrite: boolean;
  canDeploy: boolean;
  deployBlockedReason: string | null;
}

interface ApkAsset {
  tagName: string;
  releaseName: string | null;
  releaseUrl: string;
  publishedAt: string | null;
  assetName: string;
  size: number;
  downloadUrl: string;
  digest: string | null;
}

interface DeployApk {
  name: string;
  size: number;
  downloadUrl: string;
  digest: string | null;
}

interface DeployRun {
  id: number;
  runNumber: number;
  status: string;
  conclusion: string | null;
  htmlUrl: string;
  createdAt: string;
  updatedAt?: string;
  displayTitle?: string;
}

interface DeploymentRecord {
  runId: number;
  runNumber: number;
  tag: string;
  repoFullName: string;
  appName: string;
  startUrl: string;
  slug: string;
  status: string;
  conclusion: string | null;
  htmlUrl: string;
  createdAt: string;
  apk?: DeployApk | null;
  releaseUrl?: string | null;
  error?: string | null;
}

const STORAGE_KEY = "shs_deployments_v1";

function isDeploymentRecord(value: unknown): value is DeploymentRecord {
  if (!value || typeof value !== "object") return false;
  const rec = value as Partial<DeploymentRecord>;
  return (
    typeof rec.runId === "number" &&
    typeof rec.tag === "string" &&
    typeof rec.repoFullName === "string" &&
    typeof rec.status === "string" &&
    typeof rec.htmlUrl === "string"
  );
}

function loadStoredDeployments(): DeploymentRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isDeploymentRecord).slice(0, 8);
  } catch {
    return [];
  }
}

function validHttpUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function statusLabel(status: string, conclusion: string | null): string {
  if (status !== "completed") {
    return status === "in_progress" ? "Building..." : status === "queued" ? "Queued" : status;
  }
  if (conclusion === "success") return "Completed";
  if (conclusion === "failure") return "Failed";
  if (conclusion === "cancelled") return "Cancelled";
  return conclusion || "Completed";
}

export function DeployView() {
  const [checking, setChecking] = useState(true);
  const [session, setSession] = useState<SessionUser | null>(null);

  const [repos, setRepos] = useState<GhRepo[]>([]);
  const [reposLoading, setReposLoading] = useState(false);
  const [reposError, setReposError] = useState<string | null>(null);
  const [repoFilter, setRepoFilter] = useState("");
  const [selectedRepoName, setSelectedRepoName] = useState<string | null>(null);

  const [checkingReleases, setCheckingReleases] = useState(false);
  const [apkAssets, setApkAssets] = useState<ApkAsset[]>([]);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const releaseCheckRef = useRef(0);

  const [appName, setAppName] = useState("");
  const [startUrl, setStartUrl] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [deploying, setDeploying] = useState(false);
  const [dispatchedNotice, setDispatchedNotice] = useState<string | null>(null);

  const [active, setActive] = useState<DeploymentRecord | null>(null);
  const [history, setHistory] = useState<DeploymentRecord[]>([]);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as {
          authenticated?: boolean;
          user?: SessionUser;
        };
        if (cancelled) return;
        if (data.authenticated && data.user) setSession(data.user);
      } catch {
        // handled by UI as signed out
      } finally {
        if (!cancelled) {
          const stored = loadStoredDeployments();
          setHistory(stored);
          const inFlight = stored.find((d) => d.status !== "completed");
          if (inFlight) setActive(inFlight);
          setChecking(false);
        }
      }
    };
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadRepos = useCallback(async () => {
    setReposLoading(true);
    setReposError(null);
    try {
      const res = await fetch("/api/github/repos?per_page=50&visibility=all", {
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as {
        items?: GhRepo[];
        error?: string;
      };
      if (res.status === 401) {
        setSession(null);
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || "Could not load your GitHub repositories.");
      }
      const items = Array.isArray(data.items) ? data.items : [];
      setRepos(items);
      setSelectedRepoName((current) => {
        if (current && items.some((r) => r.fullName === current && r.canDeploy)) {
          return current;
        }
        const firstDeployable = items.find((r) => r.canDeploy);
        return firstDeployable ? firstDeployable.fullName : null;
      });
    } catch (err) {
      setReposError(
        err instanceof Error ? err.message : "Could not load your GitHub repositories.",
      );
    } finally {
      setReposLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      loadRepos();
    }
  }, [session, loadRepos]);

  const selectedRepo = useMemo(
    () => repos.find((r) => r.fullName === selectedRepoName) || null,
    [repos, selectedRepoName],
  );

  // Prefill the form and check for existing release APKs whenever the selected
  // repository changes.
  useEffect(() => {
    setReleaseError(null);
    setApkAssets([]);
    setFormError(null);
    setDispatchedNotice(null);
    if (!selectedRepo) return;
    setAppName(selectedRepo.name.slice(0, 48));
    setStartUrl(selectedRepo.homepage ? validHttpUrl(selectedRepo.homepage) || "" : "");

    const checkId = ++releaseCheckRef.current;
    setCheckingReleases(true);
    fetch(`/api/deploy/check?repo=${encodeURIComponent(selectedRepo.fullName)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          apkAssets?: ApkAsset[];
          error?: string;
        };
        if (checkId !== releaseCheckRef.current) return;
        if (!res.ok) {
          setReleaseError(data.error || "Could not inspect release APKs.");
          return;
        }
        setApkAssets(Array.isArray(data.apkAssets) ? data.apkAssets : []);
      })
      .catch(() => {
        if (checkId === releaseCheckRef.current) {
          setReleaseError("Could not inspect release APKs.");
        }
      })
      .finally(() => {
        if (checkId === releaseCheckRef.current) setCheckingReleases(false);
      });
  }, [selectedRepo]);

  // Persist the active deployment to history whenever it changes.
  useEffect(() => {
    if (!active) return;
    setHistory((prev) => {
      const next = [active, ...prev.filter((item) => item.runId !== active.runId)].slice(0, 8);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // storage can be unavailable in private mode; history simply stays in memory
      }
      return next;
    });
  }, [active]);

  const activeIsPolling = Boolean(
    active &&
      (active.status !== "completed" ||
        (active.conclusion === "success" && !active.apk)),
  );

  // Poll GitHub Actions until the current build finishes. When a run succeeds,
  // one more pass resolves the release APK asset.
  useEffect(() => {
    if (!active) return;
    const runId = active.runId;
    const tag = active.tag;
    if (
      active.status === "completed" &&
      (active.conclusion !== "success" || active.apk)
    ) {
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;

    const poll = async () => {
      if (cancelled) return;
      attempts += 1;
      try {
        const res = await fetch(
          `/api/deploy/status?runId=${runId}&tag=${encodeURIComponent(tag)}`,
          { cache: "no-store" },
        );
        const data = (await res.json().catch(() => ({}))) as {
          run?: DeployRun;
          apk?: DeployApk | null;
          releaseUrl?: string | null;
          releasePending?: boolean;
          error?: string;
        };
        if (cancelled) return;
        if (res.ok && data.run) {
          const run = data.run;
          const apk = data.apk || null;
          setActive((prev) => {
            if (!prev || prev.runId !== runId) return prev;
            return {
              ...prev,
              status: run.status,
              conclusion: run.conclusion,
              htmlUrl: run.htmlUrl || prev.htmlUrl,
              apk: apk || prev.apk || null,
              releaseUrl: data.releaseUrl ?? prev.releaseUrl ?? null,
              error: null,
            };
          });

          const finished = run.status === "completed";
          const success = finished && run.conclusion === "success";
          if (finished && !success) return;
          if (success && apk) return;
          if (success && data.releasePending === false && attempts >= 20) return;
          timer = setTimeout(poll, success ? 3000 : 4000);
          return;
        }
        if (res.status === 401) {
          setSession(null);
          return;
        }
        if (attempts >= 120) {
          setActive((prev) =>
            prev && prev.runId === runId
              ? { ...prev, error: data.error || "Stopped checking deployment status." }
              : prev,
          );
          return;
        }
        timer = setTimeout(poll, 5000);
      } catch {
        if (!cancelled && attempts < 120) {
          timer = setTimeout(poll, 5000);
        }
      }
    };

    timer = setTimeout(poll, 2000);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.runId, active?.status, active?.conclusion, active?.apk?.downloadUrl]);

  const filteredRepos = useMemo(() => {
    const q = repoFilter.trim().toLowerCase();
    if (!q) return repos;
    return repos.filter((repo) => {
      return (
        repo.fullName.toLowerCase().includes(q) ||
        (repo.description || "").toLowerCase().includes(q) ||
        (repo.language || "").toLowerCase().includes(q)
      );
    });
  }, [repos, repoFilter]);

  const normalizedUrl = validHttpUrl(startUrl);
  const canSubmit = Boolean(
    session &&
      selectedRepo &&
      selectedRepo.canDeploy &&
      normalizedUrl &&
      appName.trim().length > 0 &&
      !deploying &&
      !(active && active.status !== "completed"),
  );

  const slugPreview = useMemo(() => {
    const base = (selectedRepo?.name || appName || "app")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24)
      .replace(/-+$/g, "");
    return base || "app";
  }, [selectedRepo, appName]);

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepo) {
      setFormError("Select a repository first.");
      return;
    }
    if (!selectedRepo.canDeploy) {
      setFormError(selectedRepo.deployBlockedReason || "This repository cannot be deployed.");
      return;
    }
    if (!normalizedUrl) {
      setFormError("Enter a valid https:// URL for your project.");
      return;
    }
    setFormError(null);
    setDispatchedNotice(null);
    setDeploying(true);
    try {
      const res = await fetch("/api/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoFullName: selectedRepo.fullName,
          startUrl: normalizedUrl,
          appName: appName.trim(),
        }),
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        pending?: boolean;
        message?: string;
        actionsUrl?: string;
        runId?: number;
        runNumber?: number;
        tag?: string;
        slug?: string;
        appName?: string;
        sourceRepo?: string;
        startUrl?: string;
        run?: DeployRun;
        error?: string;
      };
      if (res.status === 401) {
        setSession(null);
        return;
      }
      if (!res.ok) {
        setFormError(data.error || `Deployment failed (status ${res.status}).`);
        return;
      }
      if (data.pending || !data.runId || !data.run) {
        setDispatchedNotice(
          data.message ||
            "Deployment dispatched. Check GitHub Actions for the build result.",
        );
        return;
      }
      const run = data.run;
      const record: DeploymentRecord = {
        runId: data.runId,
        runNumber: data.runNumber || run.runNumber,
        tag: data.tag || `webapk-${data.slug || slugPreview}-${run.runNumber}`,
        repoFullName: data.sourceRepo || selectedRepo.fullName,
        appName: data.appName || appName.trim(),
        startUrl: data.startUrl || normalizedUrl,
        slug: data.slug || slugPreview,
        status: run.status,
        conclusion: run.conclusion,
        htmlUrl: run.htmlUrl,
        createdAt: run.createdAt,
        apk: null,
      };
      setActive(record);
    } catch {
      setFormError("Could not reach the deploy service. Check your connection and try again.");
    } finally {
      setDeploying(false);
    }
  };

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setSession(null);
    setRepos([]);
    setSelectedRepoName(null);
    setActive(null);
  };

  const checkAgain = (record: DeploymentRecord) => {
    setActive({ ...record });
  };

  if (checking) {
    return (
      <div className="shs-panel-flat p-8 flex items-center justify-center gap-2 text-sm" style={{ color: "var(--fg-muted)" }}>
        <Loader2 className="w-4 h-4 animate-spin" />
        Checking GitHub session...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="space-y-5">
        <section className="shs-panel p-6 sm:p-8 space-y-4 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--primary)" }}>
            <Rocket className="w-4 h-4" />
            Deploy your own project
          </div>
          <h1 className="font-display text-3xl sm:text-4xl leading-tight">
            Turn your GitHub project into an installable Android app
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
            Sign in with GitHub to list your repositories. If a repo already publishes an{" "}
            <code>.apk</code> release, install it straight from SuperHyperStore. If not,
            SuperHyperStore can wrap your project&apos;s web URL into a signed WebView APK using
            GitHub Actions, then hand you the APK to sideload on Android.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              href="/login?next=/deploy"
              className="shs-btn-primary h-11 px-5 inline-flex items-center gap-2 text-sm font-semibold"
            >
              <Github className="w-4 h-4" />
              Sign in with GitHub
            </Link>
            <Link
              href="/trending"
              className="shs-btn-secondary h-11 px-5 inline-flex items-center gap-2 text-sm font-semibold"
            >
              Explore GitHub Trending
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: "1",
              title: "Sign in with GitHub",
              text: "Device-flow login or a personal access token. Your token stays in an encrypted httpOnly cookie.",
            },
            {
              step: "2",
              title: "Pick one of your repos",
              text: "SuperHyperStore checks existing release APKs and push permissions before anything runs.",
            },
            {
              step: "3",
              title: "Build & install APK",
              text: "GitHub Actions builds a signed WebView APK and stores it in a release you can download on Android.",
            },
          ].map((item) => (
            <div key={item.step} className="shs-panel-flat p-4 space-y-1.5">
              <div className="font-display text-2xl" style={{ color: "var(--primary)" }}>
                {item.step}
              </div>
              <div className="font-semibold text-sm">{item.title}</div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                {item.text}
              </p>
            </div>
          ))}
        </section>
      </div>
    );
  }

  const latestApk = apkAssets[0] || null;
  const activeSuccess = active?.status === "completed" && active.conclusion === "success";

  return (
    <div className="space-y-6">
      <section className="shs-panel p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className="w-12 h-12 flex items-center justify-center shrink-0"
            style={{
              backgroundColor: "var(--primary)",
              color: "var(--on-primary)",
              borderRadius: "var(--radius-control)",
            }}
          >
            <Rocket className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--primary)" }}>
              Developer Deploy
            </div>
            <h1 className="font-display text-3xl sm:text-4xl leading-tight tracking-tight">
              Deploy your project as an Android app
            </h1>
            <p className="text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
              Builds run on GitHub Actions in{" "}
              <span className="font-mono-code">superhypersource/superhyperstore</span>. Your token
              is only used to verify your repositories.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            className="flex items-center gap-2.5 px-3 py-2"
            style={{
              backgroundColor: "var(--surface-well)",
              border: "1px solid var(--outline)",
              borderRadius: "var(--radius-control)",
            }}
          >
            {session.avatarUrl ? (
              <img
                src={session.avatarUrl}
                alt={session.login}
                className="w-7 h-7 object-cover"
                style={{ borderRadius: "6px" }}
              />
            ) : (
              <Github className="w-5 h-5" />
            )}
            <div className="text-xs leading-tight">
              <div className="font-semibold">@{session.login}</div>
              <div style={{ color: "var(--fg-muted)" }}>GitHub connected</div>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="shs-btn-secondary h-9 px-3 text-xs font-semibold cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </section>

      {dispatchedNotice && (
        <section className="shs-panel-flat p-4 text-sm flex items-start gap-2.5" style={{ color: "var(--fg-muted)" }}>
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
          <span>{dispatchedNotice}</span>
        </section>
      )}

      {active && (
        <section
          className="shs-panel p-5 space-y-4"
          style={{
            borderColor: activeSuccess && active.apk ? "var(--primary)" : undefined,
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className="w-10 h-10 flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--surface-well)",
                  color:
                    active.status === "completed" && active.conclusion !== "success"
                      ? "var(--error)"
                      : "var(--primary)",
                  borderRadius: "var(--radius-control)",
                  border: "1px solid var(--outline)",
                }}
              >
                {active.status !== "completed" ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : activeSuccess ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <XCircle className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                  {activeIsPolling ? "Current deployment" : "Latest deployment"}
                </div>
                <h2 className="font-display text-2xl leading-tight truncate">
                  {active.appName}
                </h2>
                <div className="text-xs font-mono-code mt-0.5 truncate" style={{ color: "var(--fg-muted)" }}>
                  {active.repoFullName} · {active.tag}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <span
                className="px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1.5"
                style={{
                  backgroundColor:
                    active.status === "completed" && active.conclusion !== "success"
                      ? "color-mix(in srgb, var(--error) 12%, transparent)"
                      : "var(--primary-soft)",
                  color:
                    active.status === "completed" && active.conclusion !== "success"
                      ? "var(--error)"
                      : "var(--primary)",
                  borderRadius: "var(--radius-control)",
                }}
              >
                {active.status !== "completed" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : activeSuccess ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5" />
                )}
                {statusLabel(active.status, active.conclusion)}
              </span>
              <a
                href={active.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="shs-btn-secondary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                View run
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {active.status !== "completed" && (
            <div className="space-y-2">
              <div className="text-sm" style={{ color: "var(--fg-muted)" }}>
                GitHub Actions is building your WebView APK (compile resources → javac → d8 →
                zipalign → sign → release). This usually takes 1–2 minutes. You can leave this page
                open; progress updates automatically.
              </div>
              <div className="flex items-center gap-4 text-xs font-mono-code flex-wrap" style={{ color: "var(--fg-muted)" }}>
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  {active.startUrl}
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Clock className="w-3.5 h-3.5" />
                  {formatRelativeDate(active.createdAt)}
                </span>
              </div>
            </div>
          )}

          {active.status === "completed" && active.conclusion !== "success" && (
            <div className="text-sm" style={{ color: "var(--error)" }}>
              The build did not finish successfully. Open the GitHub Actions run to see the logs,
              fix the URL or repository issue, then try again.
              {active.error ? ` (${active.error})` : ""}
            </div>
          )}

          {activeSuccess && active.apk && (
            <div
              className="p-4 space-y-3"
              style={{
                backgroundColor: "var(--surface-well)",
                border: "1px solid var(--outline)",
                borderRadius: "var(--radius-control)",
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <Smartphone className="w-5 h-5 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">Your Android APK is ready</div>
                    <div className="text-xs font-mono-code break-all mt-0.5" style={{ color: "var(--fg-muted)" }}>
                      {active.apk.name} · {formatBytes(active.apk.size)}
                    </div>
                    {active.apk.digest && (
                      <div className="text-[11px] font-mono-code break-all mt-0.5" style={{ color: "var(--fg-muted)" }}>
                        {active.apk.digest}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <a
                    href={active.apk.downloadUrl}
                    className="shs-btn-primary h-10 px-4 inline-flex items-center gap-2 text-sm font-semibold"
                  >
                    <Download className="w-4 h-4" />
                    Download APK
                  </a>
                  {active.releaseUrl && (
                    <a
                      href={active.releaseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shs-btn-secondary h-10 px-4 inline-flex items-center gap-2 text-sm font-semibold"
                    >
                      Release
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                Install on Android: open the downloaded APK, allow install from your browser when
                prompted, and launch <strong>{active.appName}</strong>. Preview builds use an
                ephemeral signing key, so uninstall an older build before installing a newer one.
                For a permanent native app, attach an APK to a release in your own repository — it
                will appear on{" "}
                <Link
                  href={`/apps/${active.repoFullName}`}
                  className="underline font-semibold"
                  style={{ color: "var(--primary)" }}
                >
                  its SuperHyperStore app page
                </Link>
                .
              </p>
            </div>
          )}

          {activeSuccess && !active.apk && (
            <div className="flex flex-wrap items-center gap-3 text-sm" style={{ color: "var(--fg-muted)" }}>
              <span className="inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Build succeeded. Waiting for the release APK asset to appear...
              </span>
              <button
                type="button"
                onClick={() => checkAgain(active)}
                className="shs-btn-secondary h-8 px-3 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Check again
              </button>
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <section className="shs-panel p-4 sm:p-5 space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl leading-tight">Your repositories</h2>
            <button
              type="button"
              onClick={loadRepos}
              disabled={reposLoading}
              className="shs-btn-secondary h-8 px-2.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${reposLoading ? "animate-spin" : ""}`} />
              Reload
            </button>
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: "var(--fg-muted)" }}
            />
            <input
              type="search"
              value={repoFilter}
              onChange={(e) => setRepoFilter(e.target.value)}
              placeholder="Filter repos by name, language..."
              className="shs-input w-full h-9 pl-9 pr-3 text-sm"
            />
          </div>

          {reposLoading ? (
            <div className="space-y-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse"
                  style={{
                    backgroundColor: "var(--surface-well)",
                    borderRadius: "var(--radius-control)",
                    opacity: 0.7,
                  }}
                />
              ))}
            </div>
          ) : reposError ? (
            <div className="space-y-2 text-sm">
              <p style={{ color: "var(--error)" }}>{reposError}</p>
              <button
                type="button"
                onClick={loadRepos}
                className="shs-btn-secondary h-8 px-3 text-xs font-semibold cursor-pointer"
              >
                Try again
              </button>
            </div>
          ) : filteredRepos.length === 0 ? (
            <p className="text-sm py-4" style={{ color: "var(--fg-muted)" }}>
              {repos.length === 0
                ? "No repositories found for this GitHub account."
                : "No repositories match that filter."}
            </p>
          ) : (
            <div className="space-y-1.5 max-h-[430px] overflow-y-auto pr-1">
              {filteredRepos.map((repo) => {
                const selected = repo.fullName === selectedRepoName;
                return (
                  <button
                    key={repo.id}
                    type="button"
                    onClick={() => repo.canDeploy && setSelectedRepoName(repo.fullName)}
                    disabled={!repo.canDeploy}
                    title={repo.deployBlockedReason || undefined}
                    className="w-full text-left p-3 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                    style={{
                      backgroundColor: selected ? "var(--primary-soft)" : "var(--surface)",
                      border: `1px solid ${selected ? "var(--primary)" : "var(--outline)"}`,
                      borderRadius: "var(--radius-control)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm truncate">{repo.fullName}</span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        {repo.private && (
                          <Lock className="w-3.5 h-3.5" style={{ color: "var(--fg-muted)" }} aria-label="Private" />
                        )}
                        {repo.archived && (
                          <Archive className="w-3.5 h-3.5" style={{ color: "var(--fg-muted)" }} aria-label="Archived" />
                        )}
                        {selected && <Check className="w-3.5 h-3.5" style={{ color: "var(--primary)" }} />}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-[11px] mt-1 flex-wrap" style={{ color: "var(--fg-muted)" }}>
                      {repo.language && <span>{repo.language}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3 h-3" />
                        {formatCompactNumber(repo.stargazersCount)}
                      </span>
                      {repo.updatedAt && <span>Updated {formatRelativeDate(repo.updatedAt)}</span>}
                    </div>
                    {!repo.canDeploy && repo.deployBlockedReason && (
                      <div className="text-[11px] mt-1.5" style={{ color: "var(--fg-muted)" }}>
                        {repo.deployBlockedReason}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="shs-panel p-4 sm:p-5 space-y-4 lg:col-span-3">
          {!selectedRepo ? (
            <div className="p-6 text-sm text-center" style={{ color: "var(--fg-muted)" }}>
              Select a public repository with push access on the left to get started.
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl leading-tight break-all">
                    {selectedRepo.fullName}
                  </h2>
                  <a
                    href={selectedRepo.htmlUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold inline-flex items-center gap-1"
                    style={{ color: "var(--primary)" }}
                  >
                    Open on GitHub
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                {selectedRepo.description && (
                  <p className="text-sm" style={{ color: "var(--fg-muted)" }}>
                    {selectedRepo.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono-code" style={{ color: "var(--fg-muted)" }}>
                  {selectedRepo.language && <span>{selectedRepo.language}</span>}
                  <span>branch {selectedRepo.defaultBranch}</span>
                  <span>{formatCompactNumber(selectedRepo.stargazersCount)} stars</span>
                  <span>{formatCompactNumber(selectedRepo.forksCount)} forks</span>
                  {selectedRepo.pushedAt && <span>pushed {formatRelativeDate(selectedRepo.pushedAt)}</span>}
                </div>
              </div>

              {checkingReleases && (
                <div className="text-xs inline-flex items-center gap-2" style={{ color: "var(--fg-muted)" }}>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Checking GitHub Releases for existing APKs...
                </div>
              )}

              {releaseError && (
                <div className="text-xs" style={{ color: "var(--fg-muted)" }}>
                  Release check: {releaseError}
                </div>
              )}

              {latestApk && (
                <div
                  className="p-4 space-y-3"
                  style={{
                    backgroundColor: "var(--surface-well)",
                    border: "1px solid var(--outline)",
                    borderRadius: "var(--radius-control)",
                  }}
                >
                  <div className="flex items-start gap-2.5">
                    <Package className="w-5 h-5 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm">
                        Native APK release found
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>
                        {latestApk.assetName} · {formatBytes(latestApk.size)} · tag{" "}
                        <span className="font-mono-code">{latestApk.tagName || "release"}</span>
                        {latestApk.publishedAt ? ` · ${formatRelativeDate(latestApk.publishedAt)}` : ""}. This
                        repository already ships an Android APK, so it can be installed directly with
                        every SuperHyperStore feature (details, stars, favourites, update tracking).
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={latestApk.downloadUrl}
                      className="shs-btn-primary h-9 px-3.5 inline-flex items-center gap-2 text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download latest APK
                    </a>
                    <Link
                      href={`/apps/${selectedRepo.fullName}`}
                      className="shs-btn-secondary h-9 px-3.5 inline-flex items-center gap-2 text-xs font-semibold"
                    >
                      Open app page
                    </Link>
                    {apkAssets.length > 1 && (
                      <span className="text-[11px] self-center" style={{ color: "var(--fg-muted)" }}>
                        +{apkAssets.length - 1} more release APK assets
                      </span>
                    )}
                  </div>
                  <p className="text-[11px]" style={{ color: "var(--fg-muted)" }}>
                    You can still wrap the project website below if you want a WebView shell instead.
                  </p>
                </div>
              )}

              {!checkingReleases && !releaseError && apkAssets.length === 0 && (
                <div className="text-xs" style={{ color: "var(--fg-muted)" }}>
                  No <code>.apk</code> asset found in recent GitHub Releases. Wrap your project&apos;s
                  web URL below to build one.
                </div>
              )}

              <form onSubmit={handleDeploy} className="space-y-4 pt-1" style={{ borderTop: "1px solid var(--divider)" }}>
                <div className="pt-3 flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="w-4 h-4" style={{ color: "var(--primary)" }} />
                  Build a WebView APK with GitHub Actions
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                      App name
                    </span>
                    <input
                      type="text"
                      value={appName}
                      onChange={(e) => setAppName(e.target.value)}
                      maxLength={48}
                      placeholder="My Project"
                      className="shs-input w-full h-10 px-3 text-sm"
                    />
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                      Package (preview)
                    </span>
                    <div
                      className="h-10 px-3 flex items-center text-xs font-mono-code truncate"
                      style={{
                        backgroundColor: "var(--surface-well)",
                        border: "1px solid var(--outline)",
                        borderRadius: "var(--radius-control)",
                        color: "var(--fg-muted)",
                      }}
                      title={`app.superhyperstore.webapk.w${slugPreview.replace(/-/g, "")}`}
                    >
                      app.superhyperstore.webapk.w{slugPreview.replace(/-/g, "")}
                    </div>
                  </label>
                </div>

                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                    Project URL to wrap
                  </span>
                  <input
                    type="url"
                    value={startUrl}
                    onChange={(e) => setStartUrl(e.target.value)}
                    placeholder="https://yourname.github.io/your-project/"
                    className="shs-input w-full h-10 px-3 text-sm font-mono-code"
                    required
                  />
                  <span className="text-[11px] block leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                    Must be a public https URL that works in a mobile browser (GitHub Pages, Vercel,
                    Netlify, or your live demo).{" "}
                    <button
                      type="button"
                      onClick={() => setStartUrl(selectedRepo.htmlUrl)}
                      className="underline cursor-pointer"
                      style={{ color: "var(--primary)" }}
                    >
                      Use repository page
                    </button>
                  </span>
                </label>

                {formError && (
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
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className="shs-btn-primary h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {deploying ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Rocket className="w-4 h-4" />
                    )}
                    {deploying ? "Starting GitHub Actions..." : "Build Android APK"}
                  </button>
                  {active && active.status !== "completed" && (
                    <span className="text-xs" style={{ color: "var(--fg-muted)" }}>
                      Wait for the current build to finish before starting another.
                    </span>
                  )}
                </div>

                <p className="text-[11px] leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                  The APK is a lightweight Android WebView shell (JavaScript + DOM storage enabled)
                  wrapped around your URL. Builds are limited to 5 per 10 minutes and produce a
                  preview-signed release artifact. Private repositories and non-web projects need a
                  native APK attached to a GitHub Release instead — attach one to make it installable
                  from your SuperHyperStore app page.
                </p>
              </form>
            </>
          )}
        </section>
      </div>

      {history.length > 0 && (
        <section className="shs-panel p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl leading-tight">Recent deployments</h2>
            <span className="text-xs" style={{ color: "var(--fg-muted)" }}>
              Saved in this browser
            </span>
          </div>
          <div className="space-y-2">
            {history.map((item) => {
              const ok = item.status === "completed" && item.conclusion === "success";
              const failed = item.status === "completed" && item.conclusion !== "success";
              return (
                <div
                  key={item.runId}
                  className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{
                    backgroundColor: "var(--surface)",
                    border: "1px solid var(--outline)",
                    borderRadius: "var(--radius-control)",
                  }}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{item.appName}</div>
                    <div className="text-[11px] font-mono-code truncate" style={{ color: "var(--fg-muted)" }}>
                      {item.repoFullName} · {item.tag} · {statusLabel(item.status, item.conclusion)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {ok && item.apk && (
                      <a
                        href={item.apk.downloadUrl}
                        className="shs-btn-primary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        APK
                      </a>
                    )}
                    {ok && !item.apk && (
                      <button
                        type="button"
                        onClick={() => checkAgain(item)}
                        className="shs-btn-secondary h-8 px-3 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Check APK
                      </button>
                    )}
                    {(failed || !ok) && (
                      <span
                        className="text-xs font-semibold"
                        style={{ color: failed ? "var(--error)" : "var(--fg-muted)" }}
                      >
                        {statusLabel(item.status, item.conclusion)}
                      </span>
                    )}
                    <a
                      href={item.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shs-btn-secondary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      Run
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
