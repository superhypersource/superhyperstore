"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Cpu,
  Download,
  ExternalLink,
  EyeOff,
  GitFork,
  Layers,
  MessageSquare,
  Star,
} from "lucide-react";
import type {
  ReleaseAsset,
  ReleaseInfo,
  RepoSummary,
  ReviewItem,
} from "@/lib/types";
import { useStore } from "@/lib/store-context";
import {
  assetPlatformOf,
  detectVersionScheme,
  preReleaseMarkerLabel,
} from "@/lib/version-math";
import { BUNDLED_MIRRORS, rewriteAssetUrl } from "@/lib/mirrors";
import {
  formatBytes,
  formatCompactNumber,
  formatRelativeDate,
  truncateSha,
} from "@/lib/format";
import {
  artifactTypeFromFileName,
  descriptorForArtifact,
} from "@/lib/superhyper";
import { suggestRuntimeForPlatforms } from "@/lib/merge-workflow";
import { MarkdownView } from "./MarkdownView";
import { PlatformIcon, platformLabel } from "./PlatformIcon";

type TabKey = "readme" | "releases" | "reviews";

export function RepoDetailsView({
  owner,
  repoName,
}: {
  owner: string;
  repoName: string;
}) {
  const searchParams = useSearchParams();
  const host = searchParams.get("host") || "github.com";

  const {
    isFavourite,
    toggleFavourite,
    isStarred,
    toggleStarred,
    isHidden,
    toggleHidden,
    recordViewed,
    trackedApps,
    trackApp,
    removeTrackedApp,
    activeMirrorId,
    setActiveMirrorId,
    isInBundle,
    addBundleModule,
    removeBundleModule,
  } = useStore();

  const [repo, setRepo] = useState<RepoSummary | null>(null);
  const [releases, setReleases] = useState<ReleaseInfo[]>([]);
  const [readme, setReadme] = useState("");
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("readme");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({ owner, repo: repoName });
        if (host && host !== "github.com") qs.set("host", host);
        const res = await fetch(`/api/repo?${qs.toString()}`);
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Could not load repository.");
        }
        const data = await res.json();
        if (cancelled) return;
        const r: RepoSummary = data.repo;
        setRepo(r);
        setReleases(Array.isArray(data.releases) ? data.releases : []);
        setReadme(typeof data.readme === "string" ? data.readme : "");
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);

        recordViewed({
          owner: r.owner.login,
          repo: r.name,
          fullName: r.fullName,
          description: r.description,
          avatarUrl: r.owner.avatarUrl,
          stargazersCount: r.stargazersCount,
          language: r.language,
          sourceHost: r.sourceHost,
          latestReleaseTag:
            data.releases?.[0]?.tagName ?? r.latestReleaseTag ?? null,
          savedAt: Date.now(),
        });
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load repository.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [owner, repoName, host, recordViewed]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="komi-panel-flat h-44 animate-pulse" style={{ opacity: 0.6 }} />
        <div className="komi-panel-flat h-80 animate-pulse" style={{ opacity: 0.5 }} />
      </div>
    );
  }

  if (error || !repo) {
    return (
      <div className="space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Explore</span>
        </Link>
        <div className="komi-panel-flat p-6 text-sm" style={{ color: "var(--error)" }}>
          {error || "Repository not found."}
        </div>
      </div>
    );
  }

  const latestRelease = releases[0] ?? null;
  const faved = isFavourite(repo.owner.login, repo.name, repo.sourceHost);
  const starred = isStarred(repo.owner.login, repo.name, repo.sourceHost);
  const hidden = isHidden(repo.owner.login, repo.name, repo.sourceHost);
  const trackedId = `${repo.sourceHost || "github.com"}:${repo.owner.login}/${repo.name}`;
  const isTracked = trackedApps.some((a) => a.id === trackedId);

  const recommendedAsset: ReleaseAsset | null = latestRelease
    ? latestRelease.assets.find((a) => assetPlatformOf(a.name) === "Android") ||
      latestRelease.assets.find((a) => assetPlatformOf(a.name) !== null) ||
      latestRelease.assets[0] ||
      null
    : null;

  const savedRef = {
    owner: repo.owner.login,
    repo: repo.name,
    fullName: repo.fullName,
    description: repo.description,
    avatarUrl: repo.owner.avatarUrl,
    stargazersCount: repo.stargazersCount,
    language: repo.language,
    sourceHost: repo.sourceHost,
    latestReleaseTag: latestRelease?.tagName ?? repo.latestReleaseTag ?? null,
    savedAt: Date.now(),
  };

  const handleToggleTrack = () => {
    if (isTracked) {
      removeTrackedApp(trackedId);
    } else {
      trackApp({
        id: trackedId,
        owner: repo.owner.login,
        repo: repo.name,
        fullName: repo.fullName,
        name: repo.name,
        avatarUrl: repo.owner.avatarUrl,
        installedVersion: latestRelease?.tagName || repo.latestReleaseTag || "1.0.0",
        latestVersion: latestRelease?.tagName || repo.latestReleaseTag || null,
        sourceHost: repo.sourceHost,
        downloadUrl: recommendedAsset?.browserDownloadUrl ?? null,
        updateAvailable: false,
        lastCheckedAt: Date.now(),
      });
    }
  };

  const scheme = latestRelease ? detectVersionScheme(latestRelease.tagName) : null;
  const preLabel = latestRelease ? preReleaseMarkerLabel(latestRelease.tagName) : null;

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
        style={{ color: "var(--fg-muted)" }}
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to catalog</span>
      </Link>

      {/* Hero Header */}
      <section className="komi-panel p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div
              className="w-16 h-16 shrink-0 overflow-hidden flex items-center justify-center font-display text-2xl"
              style={{
                backgroundColor: "var(--surface-well)",
                border: "var(--border-panel) solid var(--outline)",
                borderRadius: "var(--radius-control)",
              }}
            >
              {repo.owner.avatarUrl ? (
                <img
                  src={repo.owner.avatarUrl}
                  alt={repo.owner.login}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{repo.name.slice(0, 1)}</span>
              )}
            </div>

            <div className="space-y-1 min-w-0">
              <div className="text-xs font-mono-code flex items-center gap-2 flex-wrap" style={{ color: "var(--fg-muted)" }}>
                <Link
                  href={`/developer/${encodeURIComponent(repo.owner.login)}`}
                  className="font-semibold hover:underline"
                  style={{ color: "var(--primary)" }}
                >
                  {repo.owner.login}
                </Link>
                {repo.sourceHost && repo.sourceHost !== "github.com" && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{repo.sourceHost}</span>
                  </>
                )}
                {repo.licenseSpdxId && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{repo.licenseSpdxId}</span>
                  </>
                )}
                {repo.archived && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span style={{ color: "var(--error)" }}>Archived</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-4xl leading-tight break-words">
                {repo.name}
              </h1>

              <p className="text-sm leading-relaxed max-w-2xl" style={{ color: "var(--fg-muted)" }}>
                {repo.description || "Open-source software repository."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {recommendedAsset && (
              <a
                href={rewriteAssetUrl(
                  recommendedAsset.browserDownloadUrl,
                  activeMirrorId,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="komi-btn-primary h-10 px-4 inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Download Latest</span>
              </a>
            )}
            <a
              href={repo.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="komi-btn-secondary h-10 px-3.5 inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Source</span>
            </a>
          </div>
        </div>

        {/* Stats row */}
        <div className="pt-4 border-t komi-divider flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-mono-code">
          <span className="inline-flex items-center gap-1.5">
            <Star className="w-4 h-4" />
            <strong>{formatCompactNumber(repo.stargazersCount)}</strong>
            <span style={{ color: "var(--fg-muted)" }}>stars</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <GitFork className="w-4 h-4" />
            <strong>{formatCompactNumber(repo.forksCount)}</strong>
            <span style={{ color: "var(--fg-muted)" }}>forks</span>
          </span>
          {repo.downloadCount > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Download className="w-4 h-4" />
              <strong>{formatCompactNumber(repo.downloadCount)}</strong>
              <span style={{ color: "var(--fg-muted)" }}>downloads</span>
            </span>
          )}
          {latestRelease && (
            <span className="inline-flex items-center gap-1.5">
              <strong>{latestRelease.tagName}</strong>
              {scheme && scheme !== "Unknown" && (
                <span style={{ color: "var(--fg-muted)" }}>({scheme})</span>
              )}
              {preLabel && (
                <span style={{ color: "var(--primary)" }}>· {preLabel}</span>
              )}
            </span>
          )}
          {repo.rating && (
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4" />
              <strong>{repo.rating.average.toFixed(1)}</strong>
              <span style={{ color: "var(--fg-muted)" }}>({repo.rating.count})</span>
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleFavourite(savedRef)}
            className="komi-btn-secondary h-9 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            style={faved ? { borderColor: "var(--primary)", color: "var(--primary)" } : undefined}
          >
            <Bookmark className="w-3.5 h-3.5" fill={faved ? "currentColor" : "none"} />
            <span>{faved ? "Saved" : "Save"}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleStarred(savedRef)}
            className="komi-btn-secondary h-9 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            style={starred ? { borderColor: "var(--primary)", color: "var(--primary)" } : undefined}
          >
            <Star className="w-3.5 h-3.5" fill={starred ? "currentColor" : "none"} />
            <span>{starred ? "Starred" : "Star locally"}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleTrack}
            className="komi-btn-secondary h-9 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            style={isTracked ? { borderColor: "var(--primary)", color: "var(--primary)" } : undefined}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isTracked ? "Tracking updates" : "Track in Library"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isInBundle(repo.fullName)) {
                removeBundleModule(repo.fullName.toLowerCase());
              } else {
                addBundleModule({
                  repo: repo.fullName,
                  name: repo.name,
                  runtime: suggestRuntimeForPlatforms(repo.availablePlatforms, repo.name),
                  accepts: "any",
                  outputs: "any",
                });
              }
            }}
            className="komi-btn-secondary h-9 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            style={
              isInBundle(repo.fullName)
                ? { borderColor: "var(--primary)", color: "var(--primary)" }
                : undefined
            }
          >
            <Layers className="w-3.5 h-3.5" />
            <span>
              {isInBundle(repo.fullName) ? "In Merge bundle" : "Add to Merge"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleHidden(repo.owner.login, repo.name, repo.sourceHost)}
            className="komi-btn-secondary h-9 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>{hidden ? "Unhide" : "Hide"}</span>
          </button>

          {(!repo.sourceHost || repo.sourceHost === "github.com") && (
            <div className="flex items-center gap-2 ml-auto text-xs">
              <span style={{ color: "var(--fg-muted)" }}>Mirror:</span>
              <select
                value={activeMirrorId}
                onChange={(e) => setActiveMirrorId(e.target.value)}
                className="komi-input h-8 px-2 text-xs font-semibold cursor-pointer"
              >
                {BUNDLED_MIRRORS.filter((m) =>
                  m.trafficKinds.includes("RELEASE_ASSET"),
                ).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {/* Tabs */}
      <div
        className="flex items-center gap-1 p-1 w-fit"
        style={{
          backgroundColor: "var(--surface-well)",
          border: "var(--border-chip) solid var(--outline)",
          borderRadius: "var(--radius-control)",
        }}
      >
        {(
          [
            { id: "readme", label: "About / README" },
            { id: "releases", label: `Releases (${releases.length})` },
            { id: "reviews", label: `Reviews (${reviews.length})` },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: active ? "var(--primary)" : "transparent",
                color: active ? "var(--on-primary)" : "var(--fg-muted)",
                borderRadius: "calc(var(--radius-control) - 2px)",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === "readme" && (
        <section className="komi-panel-flat p-6">
          <MarkdownView content={readme} />
        </section>
      )}

      {tab === "releases" && (
        <section className="space-y-4">
          {releases.length === 0 ? (
            <div className="komi-panel-flat p-6 text-sm" style={{ color: "var(--fg-muted)" }}>
              No published releases found for this repository.
            </div>
          ) : (
            releases.map((rel) => (
              <article key={rel.id} className="komi-panel-flat p-5 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl">
                      {rel.name || rel.tagName}
                    </h3>
                    <div className="text-xs font-mono-code mt-0.5" style={{ color: "var(--fg-muted)" }}>
                      {rel.tagName}
                      {rel.publishedAt && ` · ${formatRelativeDate(rel.publishedAt)}`}
                      {rel.prerelease && " · Pre-release"}
                    </div>
                  </div>
                  {rel.htmlUrl && (
                    <a
                      href={rel.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold inline-flex items-center gap-1 hover:underline"
                      style={{ color: "var(--primary)" }}
                    >
                      <span>View on forge</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {rel.body && (
                  <div className="pt-3 border-t komi-divider">
                    <MarkdownView content={rel.body} />
                  </div>
                )}

                {rel.assets.length > 0 && (
                  <div className="pt-3 border-t komi-divider space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                      Assets ({rel.assets.length})
                    </div>
                    <div className="divide-y komi-divider">
                      {rel.assets.map((asset) => {
                        const plat = assetPlatformOf(asset.name);
                        const artType = artifactTypeFromFileName(asset.name);
                        const descriptor = descriptorForArtifact(artType);
                        const href = rewriteAssetUrl(
                          asset.browserDownloadUrl,
                          activeMirrorId,
                        );
                        return (
                          <div
                            key={asset.id}
                            className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="text-sm font-semibold break-all flex items-center gap-2">
                                {plat && (
                                  <span title={platformLabel(plat)} className="shrink-0">
                                    <PlatformIcon platform={plat} className="w-3.5 h-3.5" />
                                  </span>
                                )}
                                <span>{asset.name}</span>
                              </div>
                              <div className="text-xs font-mono-code flex flex-wrap gap-x-2" style={{ color: "var(--fg-muted)" }}>
                                <span>{formatBytes(asset.size)}</span>
                                <span>·</span>
                                <span>{formatCompactNumber(asset.downloadCount)} dl</span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Cpu className="w-3 h-3" />
                                  {descriptor.type}
                                </span>
                                {asset.digest && (
                                  <>
                                    <span>·</span>
                                    <span>{truncateSha(asset.digest)}</span>
                                  </>
                                )}
                              </div>
                            </div>

                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="komi-btn-secondary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap self-start sm:self-auto"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            ))
          )}
        </section>
      )}

      {tab === "reviews" && (
        <section className="space-y-3">
          {reviews.length === 0 ? (
            <div className="komi-panel-flat p-6 text-sm" style={{ color: "var(--fg-muted)" }}>
              No community reviews published for this app yet.
            </div>
          ) : (
            reviews.map((rev) => (
              <article key={rev.id} className="komi-panel-flat p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="font-bold">{rev.authorLogin}</div>
                  <div className="font-mono-code" style={{ color: "var(--fg-muted)" }}>
                    {rev.rating}/5 · {formatRelativeDate(rev.createdAt)}
                  </div>
                </div>
                <p className="text-sm leading-relaxed">{rev.body}</p>
              </article>
            ))
          )}
        </section>
      )}
    </div>
  );
}
