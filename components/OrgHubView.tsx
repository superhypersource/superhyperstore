"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  GitBranch,
  Globe,
  Layers,
  Network,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Tag,
  Terminal,
} from "lucide-react";
import {
  filterOrgRepos,
  getConnectedEdgesForRepo,
  ORG_CATEGORIES,
  REGISTRY_APPS_JSON_URL,
  REGISTRY_SITE_URL,
  REGISTRY_SPONSORS_JSON_URL,
  SUPERHYPERSOURCE_URL,
  summarizeOrgEcosystem,
  type OrgApiResponse,
  type OrgCategory,
  type OrgRepoOverview,
} from "@/lib/org-ecosystem";
import { formatBytes, formatRelativeDate, truncateSha } from "@/lib/format";
import { useStore } from "@/lib/store-context";

export function OrgHubView() {
  const { addBundleModule, isInBundle, theme } = useStore();

  const [data, setData] = useState<OrgApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState<OrgCategory>("All");
  const [query, setQuery] = useState("");
  const [onlyWithReleases, setOnlyWithReleases] = useState(false);
  const [selectedRepo, setSelectedRepo] = useState<string | null>("superhyperstore");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadOrg = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/org${force ? "?refresh=1" : ""}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as OrgApiResponse;
      setData(json);
    } catch {
      setError("Could not load superhypersource organization data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrg(false);
  }, [loadOrg]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleAddToMerge = (repo: OrgRepoOverview) => {
    addBundleModule({
      repo: repo.fullName,
      name: repo.name,
      runtime: repo.defaultRuntime,
      accepts: repo.defaultAccepts,
      outputs: repo.defaultOutputs,
    });
  };

  const repos = data?.repos ?? [];
  const edges = data?.edges ?? [];
  const summary = useMemo(() => summarizeOrgEcosystem(repos), [repos]);

  const filteredRepos = useMemo(
    () => filterOrgRepos(repos, { category, query, onlyWithReleases }),
    [repos, category, query, onlyWithReleases],
  );

  const allReleases = useMemo(() => {
    return repos.flatMap((repo) =>
      repo.releases.map((release) => ({ repo, release })),
    );
  }, [repos]);

  const selectedConnections = useMemo(() => {
    if (!selectedRepo) return { incoming: [], outgoing: [] };
    return getConnectedEdgesForRepo(selectedRepo, edges);
  }, [selectedRepo, edges]);

  const isDark = theme.mode === "dark" || theme.mode === "oled";
  const isBlueprint = theme.personality === "blueprint";
  const animateProps =
    theme.motion === "none"
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.2 },
        };

  return (
    <motion.div {...animateProps} className="space-y-8 min-w-0 overflow-x-clip">
      {/* Original SuperHyperStore Brand Masthead & Org Hub Hero */}
      <section className="shs-panel p-5 sm:p-8 space-y-6 min-w-0">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 min-w-0">
            <img
              src={isDark ? "/hyperstore-logo-dark.jpg" : "/hyperstore-logo.jpg"}
              alt="SuperHyperStore logo"
              className="w-16 h-16 sm:w-20 sm:h-20 object-cover shrink-0"
              style={{
                border: "1px solid var(--outline)",
                borderRadius: isBlueprint ? "6px" : "16px",
              }}
            />

            <div className="space-y-2 min-w-0">
              <div
                className="text-xs font-semibold tracking-wider uppercase"
                style={{ color: "var(--fg-muted)" }}
              >
                Connected Organization Hub
              </div>
              <h1 className="font-display text-3xl sm:text-5xl leading-[1.05] tracking-tight">
                <span>SuperHyper</span>
                <span style={{ color: "var(--primary)" }}>Source</span>
              </h1>
              <p
                className="text-sm sm:text-base max-w-2xl leading-relaxed"
                style={{ color: "var(--fg-muted)" }}
              >
                {data?.org.description ||
                  "Super & Hyper Open-Source — app store, Git-backed CDN registry, AI-to-APK starter template, RepoStitch, and CLI + MCP-first developer tools."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => loadOrg(true)}
              disabled={refreshing || loading}
              className="shs-btn-secondary h-10 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
            <Link
              href="/merge"
              className="shs-btn-secondary h-10 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Merge Studio</span>
            </Link>
            <Link
              href="/alm"
              className="shs-btn-secondary h-10 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ALM Control</span>
            </Link>
            <a
              href={data?.org.htmlUrl || SUPERHYPERSOURCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="shs-btn-primary h-10 px-4 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>GitHub Org</span>
            </a>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div
          className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t"
          style={{ borderColor: "var(--outline-soft)" }}
        >
          <StatBox
            label="Connected Repos"
            value={loading ? "—" : String(summary.totalRepos)}
            sub={`${summary.liveSites} live Pages sites`}
          />
          <StatBox
            label="Published Releases"
            value={loading ? "—" : String(summary.totalReleases)}
            sub={`Across ${summary.reposWithReleases} repos`}
          />
          <StatBox
            label="Release Files"
            value={loading ? "—" : String(summary.totalAssets)}
            sub={`${summary.totalDownloads} direct downloads`}
          />
          <StatBox
            label="CDN Registry Apps"
            value={loading ? "—" : String(data?.registryApps.length ?? 0)}
            sub="Verified manifests"
          />
        </div>

        {/* Direct Ecosystem Endpoints Strip */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-mono-code">
          <a
            href={REGISTRY_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 hover:underline"
            style={{
              backgroundColor: "var(--surface-well)",
              border: "var(--border-chip) solid var(--outline)",
              borderRadius: "var(--radius-control)",
            }}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>registry storefront</span>
          </a>
          <a
            href={REGISTRY_APPS_JSON_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 hover:underline"
            style={{
              backgroundColor: "var(--surface-well)",
              border: "var(--border-chip) solid var(--outline)",
              borderRadius: "var(--radius-control)",
            }}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>apps.json</span>
          </a>
          <a
            href={REGISTRY_SPONSORS_JSON_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 hover:underline"
            style={{
              backgroundColor: "var(--surface-well)",
              border: "var(--border-chip) solid var(--outline)",
              borderRadius: "var(--radius-control)",
            }}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>sponsors.json</span>
          </a>
          {data?.fetchedAt && (
            <span className="ml-auto text-[11px]" style={{ color: "var(--fg-muted)" }}>
              Synced {formatRelativeDate(data.fetchedAt)}
            </span>
          )}
        </div>
      </section>

      {/* Honest Error / Rate-limit Banners */}
      {error && (
        <div
          className="shs-panel-flat p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ borderColor: "var(--error)" }}
        >
          <div className="flex items-center gap-2.5 text-sm" style={{ color: "var(--error)" }}>
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadOrg(true)}
            className="shs-btn-primary h-9 px-4 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Try again
          </button>
        </div>
      )}

      {(data?.rateLimited || (data?.partialErrors && data.partialErrors.length > 0)) && (
        <div
          className="shs-panel-flat p-4 flex items-start gap-3 text-xs sm:text-sm"
          style={{ backgroundColor: "var(--surface-well)" }}
        >
          <AlertTriangle
            className="w-4 h-4 shrink-0 mt-0.5"
            style={{ color: "var(--primary)" }}
          />
          <div className="space-y-1">
            {data.rateLimited && (
              <p className="font-semibold">
                GitHub API rate limit reached — release assets may be incomplete until the quota resets.
              </p>
            )}
            {data.partialErrors.map((msg) => (
              <p key={msg} style={{ color: "var(--fg-muted)" }}>
                {msg}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Connected Ecosystem Architecture Map */}
      {!loading && repos.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl leading-tight flex items-center gap-2">
                <Network className="w-6 h-6 shrink-0" style={{ color: "var(--primary)" }} />
                <span>All Repositories Connected</span>
              </h2>
              <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
                Select any repository to inspect its upstream inputs and downstream outputs across the org.
              </p>
            </div>
            {selectedRepo && (
              <span className="text-xs font-mono-code" style={{ color: "var(--primary)" }}>
                Focused: {selectedRepo}
              </span>
            )}
          </div>

          <div className="shs-panel p-4 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {repos.map((repo) => {
                const isSelected = selectedRepo === repo.name;
                const isRelated =
                  selectedConnections.incoming.some((e) => e.from === repo.name) ||
                  selectedConnections.outgoing.some((e) => e.to === repo.name);

                return (
                  <button
                    key={repo.name}
                    type="button"
                    onClick={() => setSelectedRepo(isSelected ? null : repo.name)}
                    className="text-left p-3.5 cursor-pointer transition-all"
                    style={{
                      backgroundColor: isSelected
                        ? "var(--primary)"
                        : isRelated
                          ? "var(--primary-soft)"
                          : "var(--surface-well)",
                      color: isSelected ? "var(--on-primary)" : "var(--fg)",
                      border: `var(--border-control) solid ${
                        isSelected || isRelated ? "var(--outline)" : "var(--outline-soft)"
                      }`,
                      borderRadius: "var(--radius-control)",
                      boxShadow: isSelected ? "var(--shadow-control)" : "none",
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono-code text-xs font-bold break-all">
                        {repo.name}
                      </span>
                      <span
                        className="text-[10px] font-bold uppercase shrink-0"
                        style={{ opacity: isSelected ? 0.9 : 0.7 }}
                      >
                        {repo.category}
                      </span>
                    </div>
                    <div
                      className="text-xs mt-1 font-medium"
                      style={{ opacity: isSelected ? 0.92 : 0.75 }}
                    >
                      {repo.role}
                    </div>
                    <div
                      className="flex items-center gap-2 mt-2 text-[11px] font-mono-code"
                      style={{ opacity: isSelected ? 0.9 : 0.7 }}
                    >
                      <span>{repo.latestVersion || "unreleased"}</span>
                      <span>·</span>
                      <span>{repo.defaultRuntime}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedRepo && (
              <div
                className="pt-4 border-t grid grid-cols-1 md:grid-cols-2 gap-4"
                style={{ borderColor: "var(--outline-soft)" }}
              >
                <div className="space-y-2">
                  <div
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: "var(--fg-muted)" }}
                  >
                    Feeds Into {selectedRepo} ({selectedConnections.incoming.length})
                  </div>
                  {selectedConnections.incoming.length === 0 ? (
                    <p className="text-xs" style={{ color: "var(--fg-muted)" }}>
                      Root source repository (no upstream org dependency).
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {selectedConnections.incoming.map((edge) => (
                        <li
                          key={`${edge.from}-${edge.to}`}
                          className="flex items-center gap-2 text-xs font-mono-code"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedRepo(edge.from)}
                            className="font-bold underline cursor-pointer"
                            style={{ color: "var(--primary)" }}
                          >
                            {edge.from}
                          </button>
                          <ArrowRight className="w-3 h-3 shrink-0" />
                          <span style={{ color: "var(--fg-muted)" }}>{edge.label}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-2">
                  <div
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: "var(--fg-muted)" }}
                  >
                    Outputs From {selectedRepo} ({selectedConnections.outgoing.length})
                  </div>
                  {selectedConnections.outgoing.length === 0 ? (
                    <p className="text-xs" style={{ color: "var(--fg-muted)" }}>
                      Leaf destination or standalone runtime surface.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {selectedConnections.outgoing.map((edge) => (
                        <li
                          key={`${edge.from}-${edge.to}`}
                          className="flex items-center gap-2 text-xs font-mono-code"
                        >
                          <ArrowRight className="w-3 h-3 shrink-0" />
                          <button
                            type="button"
                            onClick={() => setSelectedRepo(edge.to)}
                            className="font-bold underline cursor-pointer"
                            style={{ color: "var(--primary)" }}
                          >
                            {edge.to}
                          </button>
                          <span style={{ color: "var(--fg-muted)" }}>— {edge.label}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Releases, Versions & Downloadable Files */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl leading-tight flex items-center gap-2">
            <Package className="w-6 h-6 shrink-0" style={{ color: "var(--primary)" }} />
            <span>Releases, Versions &amp; Files</span>
          </h2>
          <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
            Live GitHub releases, version tags, checksums, and downloadable binary assets from superhypersource.
          </p>
        </div>

        {loading ? (
          <div className="shs-panel-flat h-40 animate-pulse" style={{ opacity: 0.6 }} />
        ) : allReleases.length === 0 ? (
          <div className="shs-panel-flat p-6 text-sm" style={{ color: "var(--fg-muted)" }}>
            No live GitHub releases returned right now. Check the repository links below or retry after GitHub rate limits reset.
          </div>
        ) : (
          <div className="space-y-4">
            {allReleases.map(({ repo, release }) => (
              <div key={`${repo.name}-${release.tagName}`} className="shs-panel p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/apps/${repo.fullName}`}
                        className="font-display text-xl hover:underline"
                      >
                        {repo.name}
                      </Link>
                      <span
                        className="font-mono-code text-xs font-bold px-2 py-0.5"
                        style={{
                          backgroundColor: "var(--primary)",
                          color: "var(--on-primary)",
                          border: "var(--border-chip) solid var(--outline)",
                          borderRadius: "var(--radius-control)",
                        }}
                      >
                        {release.tagName}
                      </span>
                      <span
                        className="text-[11px] font-mono-code uppercase"
                        style={{ color: "var(--fg-muted)" }}
                      >
                        {release.versionScheme}
                        {release.prerelease ? " · pre-release" : " · stable"}
                      </span>
                    </div>
                    <p className="text-sm font-medium">{release.name}</p>
                    {release.publishedAt && (
                      <p className="text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
                        Published {formatRelativeDate(release.publishedAt)}
                      </p>
                    )}
                  </div>

                  <a
                    href={release.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shs-btn-secondary h-9 px-3 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Release Notes</span>
                  </a>
                </div>

                {release.assets.length === 0 ? (
                  <div
                    className="text-xs font-mono-code pt-3 border-t border-dashed"
                    style={{
                      color: "var(--fg-muted)",
                      borderColor: "var(--outline-soft)",
                    }}
                  >
                    No binary release assets attached — web / source release.
                  </div>
                ) : (
                  <div
                    className="pt-3 border-t border-dashed space-y-2"
                    style={{ borderColor: "var(--outline-soft)" }}
                  >
                    {release.assets.map((asset) => (
                      <div
                        key={asset.downloadUrl}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3"
                        style={{
                          backgroundColor: "var(--surface-well)",
                          border: "var(--border-chip) solid var(--outline)",
                          borderRadius: "var(--radius-control)",
                        }}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-mono-code text-xs font-bold break-all">
                            {asset.name}
                          </div>
                          <div
                            className="flex flex-wrap items-center gap-3 text-[11px] font-mono-code tabular-nums"
                            style={{ color: "var(--fg-muted)" }}
                          >
                            <span>{formatBytes(asset.size)}</span>
                            <span>{asset.downloadCount} downloads</span>
                            {asset.digest && (
                              <span>sha256: {truncateSha(asset.digest.replace(/^sha256:/, ""))}</span>
                            )}
                          </div>
                        </div>

                        <a
                          href={asset.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shs-btn-primary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Complete Repository Directory */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl leading-tight flex items-center gap-2">
              <GitBranch className="w-6 h-6 shrink-0" style={{ color: "var(--primary)" }} />
              <span>Organization Repositories</span>
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
              Every repository in superhypersource with direct release status, store link, and Merge Studio hook.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyWithReleases}
              onChange={(e) => setOnlyWithReleases(e.target.checked)}
              className="w-4 h-4 accent-[var(--primary)] cursor-pointer"
            />
            <span>With releases only</span>
          </label>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: "var(--fg-muted)" }}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter repos by name, role, language, or version..."
              className="shs-input w-full h-10 pl-9 pr-3 text-sm"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {ORG_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className="px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: active ? "var(--primary)" : "var(--surface)",
                    color: active ? "var(--on-primary)" : "var(--fg-muted)",
                    border: `1px solid ${active ? "var(--primary)" : "var(--outline)"}`,
                    borderRadius: "var(--radius-control)",
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="shs-panel-flat h-52 animate-pulse"
                style={{ opacity: 0.6 }}
              />
            ))}
          </div>
        ) : filteredRepos.length === 0 ? (
          <div className="shs-panel-flat p-8 text-center text-sm" style={{ color: "var(--fg-muted)" }}>
            No repositories match your current filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRepos.map((repo) => {
              const inMerge = isInBundle(repo.fullName);
              return (
                <article
                  key={repo.fullName}
                  className="shs-panel p-5 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div
                        className="text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: "var(--primary)" }}
                      >
                        {repo.category} · {repo.role}
                      </div>
                      <h3 className="font-display text-xl leading-tight mt-0.5 break-all">
                        {repo.name}
                      </h3>
                    </div>
                    <span
                      className="font-mono-code text-[11px] font-bold px-2 py-0.5 shrink-0"
                      style={{
                        backgroundColor: repo.latestVersion
                          ? "var(--primary-soft)"
                          : "var(--surface-well)",
                        border: "var(--border-chip) solid var(--outline)",
                        borderRadius: "var(--radius-control)",
                        color: "var(--fg)",
                      }}
                    >
                      {repo.latestVersion || "no release"}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm leading-relaxed flex-1" style={{ color: "var(--fg-muted)" }}>
                    {repo.description}
                  </p>

                  <div
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-code"
                    style={{ color: "var(--fg-muted)" }}
                  >
                    <span>{repo.language || "Config/Docs"}</span>
                    <span>{repo.license || "Custom"}</span>
                    <span>branch: {repo.defaultBranch}</span>
                    {repo.assetCount > 0 && <span>{repo.assetCount} files</span>}
                  </div>

                  {repo.tags.length > 0 && (
                    <div className="text-[11px] font-mono-code truncate" style={{ color: "var(--fg-muted)" }}>
                      Tags: {repo.tags.slice(0, 4).join(", ")}
                      {repo.tags.length > 4 ? ` +${repo.tags.length - 4}` : ""}
                    </div>
                  )}

                  <div
                    className="pt-3 border-t border-dashed flex flex-wrap items-center gap-2"
                    style={{ borderColor: "var(--outline-soft)" }}
                  >
                    <Link
                      href={`/apps/${repo.fullName}`}
                      className="shs-btn-primary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <span>Details</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleAddToMerge(repo)}
                      className="shs-btn-secondary h-8 px-2.5 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {inMerge ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>In Merge</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3" />
                          <span>Merge</span>
                        </>
                      )}
                    </button>

                    {repo.homepage && (
                      <a
                        href={repo.homepage}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open live site for ${repo.name}`}
                        title="Live site"
                        className="shs-btn-secondary h-8 w-8 inline-flex items-center justify-center"
                      >
                        <Globe className="w-3.5 h-3.5" />
                      </a>
                    )}

                    <a
                      href={repo.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${repo.name} on GitHub`}
                      title="GitHub repository"
                      className="shs-btn-secondary h-8 w-8 inline-flex items-center justify-center ml-auto"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Complete Setup & Quickstart */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl leading-tight flex items-center gap-2">
              <Terminal className="w-6 h-6 shrink-0" style={{ color: "var(--primary)" }} />
              <span>Setup &amp; Quickstart</span>
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
              Copy-ready commands for local storefront setup, CDN registry feeds, starter APK releases, and CLI/MCP tools.
            </p>
          </div>
          <Link
            href="/merge"
            className="text-xs font-mono-code font-bold inline-flex items-center gap-1 hover:underline"
            style={{ color: "var(--primary)" }}
          >
            <span>Open superhyper.json Merge Builder</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(data?.setupGuides ?? []).map((guide) => {
            const cmdText = guide.commands.join("\n");
            const copied = copiedId === guide.repo;
            const isMergeGuide = guide.repo === "merge-workflow";
            return (
              <div key={guide.repo} className="shs-panel p-5 space-y-3 min-w-0 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div
                      className="text-[10px] font-mono-code font-bold uppercase break-all"
                      style={{ color: "var(--primary)" }}
                    >
                      {isMergeGuide ? "superhyper.bundle/v1" : `superhypersource/${guide.repo}`}
                    </div>
                    <h3 className="font-display text-lg leading-tight mt-0.5">
                      {guide.title}
                    </h3>
                    <p className="text-xs mt-1" style={{ color: "var(--fg-muted)" }}>
                      {guide.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(guide.repo, cmdText)}
                    aria-label={`Copy setup commands for ${guide.repo}`}
                    className="shs-btn-secondary h-8 px-2.5 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <pre
                  className="p-3 text-[11px] font-mono-code whitespace-pre-wrap break-all leading-relaxed flex-1"
                  style={{
                    backgroundColor: "var(--surface-well)",
                    border: "var(--border-chip) solid var(--outline)",
                    borderRadius: "var(--radius-control)",
                  }}
                >
                  <code>{cmdText}</code>
                </pre>

                {guide.liveUrl && (
                  <a
                    href={guide.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-mono-code font-semibold hover:underline break-all"
                    style={{ color: "var(--primary)" }}
                  >
                    <Globe className="w-3 h-3 shrink-0" />
                    <span>{guide.liveUrl}</span>
                  </a>
                )}

                {isMergeGuide && (
                  <Link
                    href="/merge"
                    className="inline-flex items-center gap-1 text-xs font-mono-code font-semibold hover:underline"
                    style={{ color: "var(--primary)" }}
                  >
                    <Layers className="w-3 h-3 shrink-0" />
                    <span>Open Merge Studio → Export superhyper.json</span>
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}

function StatBox({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div
      className="p-3.5"
      style={{
        backgroundColor: "var(--surface-well)",
        border: "var(--border-chip) solid var(--outline)",
        borderRadius: "var(--radius-control)",
      }}
    >
      <div
        className="text-[11px] font-bold uppercase tracking-wider"
        style={{ color: "var(--fg-muted)" }}
      >
        {label}
      </div>
      <div className="font-display text-2xl sm:text-3xl leading-tight tabular-nums mt-0.5">
        {value}
      </div>
      <div className="text-[11px] font-mono-code mt-0.5" style={{ color: "var(--fg-muted)" }}>
        {sub}
      </div>
    </div>
  );
}
