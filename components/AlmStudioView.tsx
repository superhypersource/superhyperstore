"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Blocks,
  Box,
  Check,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileCode2,
  GitBranch,
  Layers,
  Network,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Terminal,
  Workflow,
} from "lucide-react";
import {
  ALM_LOOP_WORKFLOW_YAML,
  ALM_STAGES,
  buildAlmManifest,
  buildSmartRouterConfig,
  DUAL_ORG_EDGES,
  generateAgentMd,
  generateDiscoveryScript,
  summarizeAlmControlPlane,
  type AlmApiResponse,
  type AlmStageId,
  type RamTierId,
} from "@/lib/alm-control-plane";
import { formatRelativeDate } from "@/lib/format";
import { useStore } from "@/lib/store-context";

type ArtifactTabId = "manifest" | "workflow" | "agent" | "script" | "router";

const STAGE_ICONS: Record<AlmStageId, React.ComponentType<{ className?: string }>> = {
  discovery: Search,
  orchestration: Network,
  automation: Terminal,
  security: ShieldCheck,
  sandbox: Box,
  release: Package,
};

const ARTIFACT_TABS: Array<{
  id: ArtifactTabId;
  label: string;
  filename: string;
  targetPath: string;
  mime: string;
  description: string;
}> = [
  {
    id: "manifest",
    label: "ALM-MANIFEST.json",
    filename: "ALM-MANIFEST.json",
    targetPath: "./ALM-MANIFEST.json",
    mime: "application/json",
    description:
      "Live dual-org manifest generated from real GitHub repositories across superhypersource and 1nsharma-labs.",
  },
  {
    id: "workflow",
    label: "alm-loop.yml",
    filename: "alm-loop.yml",
    targetPath: ".github/workflows/alm-loop.yml",
    mime: "text/yaml",
    description:
      "PR guardrail workflow running static secret scans, manifest validation, Node lint/test/build checks, and weekly discovery snapshots.",
  },
  {
    id: "agent",
    label: "AGENT.md",
    filename: "AGENT.md",
    targetPath: "./AGENT.md",
    mime: "text/markdown",
    description:
      "Shared operating instructions for coding agents and contributors across both organizations.",
  },
  {
    id: "script",
    label: "discover-orgs.mjs",
    filename: "discover-orgs.mjs",
    targetPath: "scripts/discover-orgs.mjs",
    mime: "text/javascript",
    description:
      "Zero-dependency Node 18+ script for Windows 10, macOS, or Linux to scan both orgs locally and refresh ALM-MANIFEST.json.",
  },
  {
    id: "router",
    label: "slm-router.json",
    filename: "slm-router.json",
    targetPath: "./slm-router.json",
    mime: "application/json",
    description:
      "Local-first SLM + cloud LLM fallback routing specification (env var key names only — no secrets stored).",
  },
];

const RAM_TIERS: Array<{ id: RamTierId; label: string; hint: string }> = [
  { id: "4gb", label: "4 GB RAM", hint: "Ultra-lite CPU" },
  { id: "8gb", label: "8 GB RAM", hint: "Recommended" },
  { id: "16gb", label: "16 GB RAM", hint: "Power mode" },
];

export function AlmStudioView() {
  const { theme } = useStore();

  const [data, setData] = useState<AlmApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedStageId, setSelectedStageId] = useState<AlmStageId>("security");
  const [activeTab, setActiveTab] = useState<ArtifactTabId>("manifest");
  const [ramTier, setRamTier] = useState<RamTierId>("8gb");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadAlm = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/alm${force ? "?refresh=1" : ""}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as AlmApiResponse;
      setData(json);
    } catch {
      setError("Could not load dual-org ALM repository data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAlm(false);
  }, [loadAlm]);

  const repos = useMemo(() => data?.repos ?? [], [data]);
  const stages = data?.stages ?? ALM_STAGES;
  const edges = data?.edges ?? DUAL_ORG_EDGES;
  const summary = useMemo(() => summarizeAlmControlPlane(repos), [repos]);

  const selectedStage = useMemo(
    () => stages.find((s) => s.id === selectedStageId) ?? stages[0],
    [stages, selectedStageId],
  );

  const selectedStageRepos = useMemo(
    () => repos.filter((r) => !r.isDomainBlock && r.stage === selectedStage.id),
    [repos, selectedStage.id],
  );

  const domainBlocks = useMemo(
    () => repos.filter((r) => r.isDomainBlock),
    [repos],
  );

  const routerConfig = useMemo(() => buildSmartRouterConfig(ramTier), [ramTier]);
  const manifest = useMemo(
    () =>
      buildAlmManifest(
        repos,
        ramTier,
        data?.fetchedAt || "2026-12-22T00:00:00.000Z",
      ),
    [repos, ramTier, data?.fetchedAt],
  );

  const activeArtifactMeta =
    ARTIFACT_TABS.find((t) => t.id === activeTab) ?? ARTIFACT_TABS[0];

  const activeArtifactContent = useMemo(() => {
    switch (activeTab) {
      case "manifest":
        return JSON.stringify(manifest, null, 2);
      case "workflow":
        return ALM_LOOP_WORKFLOW_YAML;
      case "agent":
        return generateAgentMd(manifest);
      case "script":
        return generateDiscoveryScript();
      case "router":
        return JSON.stringify(routerConfig, null, 2);
    }
  }, [activeTab, manifest, routerConfig]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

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
      {/* Header Hero */}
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
                Shared Dual-Org Control Plane
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl leading-[1.06] tracking-tight">
                <span>Autonomous </span>
                <span style={{ color: "var(--primary)" }}>ALM</span>
                <span> Hub</span>
              </h1>
              <p
                className="text-sm sm:text-base max-w-2xl leading-relaxed"
                style={{ color: "var(--fg-muted)" }}
              >
                Live repository discovery connecting{" "}
                <span className="font-mono-code whitespace-nowrap" style={{ color: "var(--fg)" }}>
                  superhypersource
                </span>{" "}
                and{" "}
                <span className="font-mono-code whitespace-nowrap" style={{ color: "var(--fg)" }}>
                  1nsharma-labs
                </span>{" "}
                into a 6-stage, local-first pipeline with exportable manifests,
                GitHub Actions guardrails, and an 8 GB RAM SLM-first routing config.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => loadAlm(true)}
              disabled={refreshing || loading}
              className="shs-btn-secondary h-10 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <Link
              href="/org"
              className="shs-btn-secondary h-10 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Network className="w-3.5 h-3.5" />
              <span>Org Hub</span>
            </Link>
            <button
              type="button"
              onClick={() =>
                handleDownload(
                  JSON.stringify(manifest, null, 2),
                  "ALM-MANIFEST.json",
                  "application/json",
                )
              }
              disabled={loading}
              className="shs-btn-primary h-10 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Manifest</span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t"
          style={{ borderColor: "var(--outline-soft)" }}
        >
          <KpiTile
            label="Live Public Repos"
            value={loading ? "—" : String(summary.totalLiveRepos)}
            sub={`${summary.domainBlocks} domain plugin blocks`}
          />
          <KpiTile
            label="superhypersource"
            value={loading ? "—" : String(summary.superhyperRepos)}
            sub="Storefront, CLI & templates"
          />
          <KpiTile
            label="1nsharma-labs"
            value={loading ? "—" : String(summary.nsharmaRepos)}
            sub="Mesh, Armor & MCP blocks"
          />
          <KpiTile
            label="Stages Covered"
            value={loading ? "—" : `${summary.coveredStages}/6`}
            sub={`${summary.totalPlannedSlots} planned blueprint slots`}
          />
        </div>

        {/* Honest Dual-Org Summary Strip */}
        {!loading && data?.orgs && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {data.orgs.map((org) => (
              <div
                key={org.login}
                className="flex items-start justify-between gap-3 p-3.5"
                style={{
                  backgroundColor: "var(--surface-well)",
                  border: "1px solid var(--outline-soft)",
                  borderRadius: "var(--radius-control)",
                }}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code text-xs font-bold">{org.login}</span>
                    <span
                      className="text-[11px] font-mono-code"
                      style={{
                        color:
                          org.source === "live" ? "var(--primary)" : "var(--error)",
                      }}
                    >
                      {org.source === "live" ? "live GitHub API" : "unavailable"}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                    {org.description}
                  </p>
                </div>
                <a
                  href={org.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${org.login} on GitHub`}
                  className="shs-btn-secondary h-8 w-8 inline-flex items-center justify-center shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        )}

        {data?.fetchedAt && (
          <div className="text-[11px] font-mono-code" style={{ color: "var(--fg-muted)" }}>
            Synced {formatRelativeDate(data.fetchedAt)} · Exportable blueprints only (no background daemon running on server)
          </div>
        )}
      </section>

      {/* Honest Error / Partial Warning Banners */}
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
            onClick={() => loadAlm(true)}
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
                GitHub API rate limit reached — some organization listings may be incomplete until quota resets.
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

      {/* 6-Stage Autonomous ALM Pipeline */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl leading-tight flex items-center gap-2">
              <Workflow className="w-6 h-6 shrink-0" style={{ color: "var(--primary)" }} />
              <span>6-Stage Autonomous ALM Loop</span>
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
              Select any stage to inspect live repositories mapped from both orgs and any planned blueprint slots.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {stages.map((stage) => {
            const Icon = STAGE_ICONS[stage.id];
            const active = stage.id === selectedStage.id;
            const stageCount = repos.filter(
              (r) => !r.isDomainBlock && r.stage === stage.id,
            ).length;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStageId(stage.id)}
                aria-pressed={active}
                className="text-left p-4 cursor-pointer transition-all"
                style={{
                  backgroundColor: active ? "var(--primary)" : "var(--surface)",
                  color: active ? "var(--on-primary)" : "var(--fg)",
                  border: `var(--border-control) solid ${
                    active ? "var(--primary)" : "var(--outline)"
                  }`,
                  borderRadius: "var(--radius-panel)",
                  boxShadow: active ? "var(--shadow-control)" : "var(--shadow-panel)",
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider opacity-80">
                    Stage {stage.order}
                  </span>
                  <Icon className="w-4 h-4 shrink-0 opacity-90" />
                </div>
                <div className="font-display text-lg leading-tight mt-1.5">
                  {stage.title}
                </div>
                <div className="text-xs mt-1 leading-snug opacity-80">
                  {stage.subtitle}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-[11px] font-mono-code tabular-nums opacity-90">
                  <span>{loading ? "—" : `${stageCount} live`}</span>
                  {stage.plannedSlots.length > 0 && (
                    <span>· {stage.plannedSlots.length} planned</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Stage Details */}
        <div className="shs-panel p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div
                className="text-[11px] font-mono-code font-bold uppercase tracking-wider"
                style={{ color: "var(--primary)" }}
              >
                Stage {selectedStage.order} · {selectedStage.shortTitle}
              </div>
              <h3 className="font-display text-2xl leading-tight">
                {selectedStage.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                {selectedStage.summary}
              </p>
            </div>

            <div
              className="p-3.5 md:max-w-xs shrink-0 space-y-1"
              style={{
                backgroundColor: "var(--surface-well)",
                border: "1px solid var(--outline-soft)",
                borderRadius: "var(--radius-control)",
              }}
            >
              <div
                className="text-[10px] font-bold uppercase tracking-wider"
                style={{ color: "var(--primary)" }}
              >
                Stage Guardrail
              </div>
              <p className="text-xs leading-relaxed">{selectedStage.guardrail}</p>
            </div>
          </div>

          <div
            className="text-xs font-mono-code flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 border-t border-dashed"
            style={{ borderColor: "var(--outline-soft)", color: "var(--fg-muted)" }}
          >
            <span className="font-bold uppercase" style={{ color: "var(--fg)" }}>
              Outputs:
            </span>
            {selectedStage.outputs.map((out) => (
              <span key={out}>{out}</span>
            ))}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="shs-panel-flat h-32 animate-pulse"
                  style={{ opacity: 0.6 }}
                />
              ))}
            </div>
          ) : selectedStageRepos.length === 0 && selectedStage.plannedSlots.length === 0 ? (
            <div className="text-sm py-4" style={{ color: "var(--fg-muted)" }}>
              No public repositories are currently mapped to this stage.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {selectedStageRepos.map((repo) => (
                <article
                  key={repo.fullName}
                  className="p-4 flex flex-col gap-2 min-w-0"
                  style={{
                    backgroundColor: "var(--surface-well)",
                    border: "1px solid var(--outline-soft)",
                    borderRadius: "var(--radius-control)",
                  }}
                >
                  <div className="min-w-0">
                    <div
                      className="text-[10px] font-mono-code font-bold uppercase"
                      style={{ color: "var(--primary)" }}
                    >
                      {repo.org}
                    </div>
                    <h4 className="font-display text-base leading-tight break-all mt-0.5">
                      {repo.name}
                    </h4>
                    <div className="text-xs font-medium mt-0.5" style={{ color: "var(--fg)" }}>
                      {repo.roleLabel}
                    </div>
                  </div>

                  {repo.description && (
                    <p
                      className="text-xs leading-relaxed line-clamp-2 flex-1"
                      style={{ color: "var(--fg-muted)" }}
                    >
                      {repo.description}
                    </p>
                  )}

                  <div
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-code tabular-nums pt-2 border-t border-dashed"
                    style={{ borderColor: "var(--divider)", color: "var(--fg-muted)" }}
                  >
                    <span>{repo.language || "Docs/Spec"}</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Star className="w-3 h-3" />
                      {repo.stars}
                    </span>
                    {repo.license && <span>{repo.license}</span>}
                    <a
                      href={repo.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto inline-flex items-center gap-1 font-semibold hover:underline"
                      style={{ color: "var(--primary)" }}
                    >
                      <span>GitHub</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </article>
              ))}

              {selectedStage.plannedSlots.map((slot) => (
                <article
                  key={`${slot.org}/${slot.name}`}
                  className="p-4 flex flex-col gap-2 min-w-0 border-dashed"
                  style={{
                    backgroundColor: "transparent",
                    border: "1.5px dashed var(--outline)",
                    borderRadius: "var(--radius-control)",
                  }}
                >
                  <div className="min-w-0">
                    <div
                      className="text-[10px] font-mono-code font-bold uppercase"
                      style={{ color: "var(--fg-muted)" }}
                    >
                      {slot.org} · planned / unlisted
                    </div>
                    <h4 className="font-display text-base leading-tight break-all mt-0.5">
                      {slot.name}
                    </h4>
                  </div>
                  <p className="text-xs leading-relaxed flex-1" style={{ color: "var(--fg-muted)" }}>
                    {slot.purpose}
                  </p>
                  <div className="text-[11px] font-mono-code" style={{ color: "var(--fg-muted)" }}>
                    Not returned by public GitHub API yet.
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Control Plane Artifacts Exporter */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl leading-tight flex items-center gap-2">
              <FileCode2 className="w-6 h-6 shrink-0" style={{ color: "var(--primary)" }} />
              <span>Exportable Control Plane Files</span>
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
              Copy or download real configuration files for your repositories, GitHub Actions runner, and local 8 GB RAM setup.
            </p>
          </div>
          <Link
            href="/merge"
            className="text-xs font-mono-code font-bold inline-flex items-center gap-1 hover:underline"
            style={{ color: "var(--primary)" }}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Merge Studio</span>
          </Link>
        </div>

        <div className="shs-panel p-4 sm:p-6 space-y-4 min-w-0">
          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Control plane export files"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {ARTIFACT_TABS.map((tab) => {
              const selected = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className="px-3.5 py-2 text-xs font-mono-code font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: selected ? "var(--primary)" : "var(--surface-well)",
                    color: selected ? "var(--on-primary)" : "var(--fg)",
                    border: `1px solid ${selected ? "var(--primary)" : "var(--outline)"}`,
                    borderRadius: "var(--radius-control)",
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* RAM Tier selector when viewing router, manifest, or agent */}
          {(activeTab === "router" || activeTab === "manifest" || activeTab === "agent") && (
            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5"
              style={{
                backgroundColor: "var(--surface-well)",
                border: "1px solid var(--outline-soft)",
                borderRadius: "var(--radius-control)",
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Cpu className="w-4 h-4 shrink-0" style={{ color: "var(--primary)" }} />
                <div className="text-xs min-w-0">
                  <span className="font-semibold">Hardware Profile: </span>
                  <span className="font-mono-code" style={{ color: "var(--fg-muted)" }}>
                    {routerConfig.localSlm.modelId} ({routerConfig.localSlm.quantization}, ~
                    {routerConfig.localSlm.estimatedDownloadMb} MB)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {RAM_TIERS.map((tier) => {
                  const active = ramTier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setRamTier(tier.id)}
                      aria-pressed={active}
                      className="px-2.5 py-1 text-[11px] font-mono-code font-bold cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: active ? "var(--primary)" : "var(--surface)",
                        color: active ? "var(--on-primary)" : "var(--fg)",
                        border: `1px solid ${active ? "var(--primary)" : "var(--outline)"}`,
                        borderRadius: "var(--radius-control)",
                      }}
                    >
                      {tier.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active Artifact Header & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="font-mono-code text-xs font-bold" style={{ color: "var(--primary)" }}>
                Save as: {activeArtifactMeta.targetPath}
              </div>
              <p className="text-xs" style={{ color: "var(--fg-muted)" }}>
                {activeArtifactMeta.description}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy(activeArtifactMeta.id, activeArtifactContent)}
                className="shs-btn-secondary h-9 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === activeArtifactMeta.id ? (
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

              <button
                type="button"
                onClick={() =>
                  handleDownload(
                    activeArtifactContent,
                    activeArtifactMeta.filename,
                    activeArtifactMeta.mime,
                  )
                }
                className="shs-btn-primary h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>
          </div>

          <pre
            className="p-4 text-[11px] sm:text-xs font-mono-code overflow-x-auto max-h-[420px] leading-relaxed"
            style={{
              backgroundColor: "var(--surface-well)",
              border: "1px solid var(--outline-soft)",
              borderRadius: "var(--radius-control)",
            }}
          >
            <code>{activeArtifactContent}</code>
          </pre>
        </div>
      </section>

      {/* Cross-Org Architecture Connections */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl leading-tight flex items-center gap-2">
            <GitBranch className="w-6 h-6 shrink-0" style={{ color: "var(--primary)" }} />
            <span>Cross-Org Mesh Connections</span>
          </h2>
          <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
            How repositories from both GitHub organizations connect over MCP contracts, security gates, sandboxes, and manifest feeds.
          </p>
        </div>

        <div className="shs-panel p-4 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {edges.map((edge) => (
              <div
                key={`${edge.from}-${edge.to}`}
                className="p-3.5 space-y-1 min-w-0"
                style={{
                  backgroundColor: "var(--surface-well)",
                  border: "1px solid var(--outline-soft)",
                  borderRadius: "var(--radius-control)",
                }}
              >
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-code font-bold break-all">
                  <span>{edge.from}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--primary)" }} />
                  <span style={{ color: "var(--primary)" }}>{edge.to}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs" style={{ color: "var(--fg-muted)" }}>
                  <span>{edge.label}</span>
                  <span className="font-mono-code text-[10px] uppercase shrink-0">
                    {edge.kind}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* India-First / Domain Plugin Blocks */}
      {!loading && domainBlocks.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl leading-tight flex items-center gap-2">
              <Blocks className="w-6 h-6 shrink-0" style={{ color: "var(--primary)" }} />
              <span>Domain &amp; India-First Plugin Blocks</span>
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
              Composable open-source modules from 1nsharma-labs ready to wire behind MCP connectors (billing, UPI, voice, and WhatsApp).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {domainBlocks.map((block) => (
              <article key={block.fullName} className="shs-panel p-4 flex flex-col gap-2 min-w-0">
                <div className="text-[10px] font-mono-code font-bold uppercase" style={{ color: "var(--primary)" }}>
                  {block.org} · {block.roleLabel}
                </div>
                <h3 className="font-display text-lg leading-tight break-all">
                  {block.name}
                </h3>
                {block.description && (
                  <p className="text-xs leading-relaxed line-clamp-2 flex-1" style={{ color: "var(--fg-muted)" }}>
                    {block.description}
                  </p>
                )}
                <div
                  className="flex items-center gap-3 text-[11px] font-mono-code pt-2 border-t border-dashed"
                  style={{ borderColor: "var(--divider)", color: "var(--fg-muted)" }}
                >
                  <span>{block.language || "Library"}</span>
                  <span className="inline-flex items-center gap-0.5 tabular-nums">
                    <Star className="w-3 h-3" />
                    {block.stars}
                  </span>
                  <a
                    href={block.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 font-semibold hover:underline"
                    style={{ color: "var(--primary)" }}
                  >
                    <span>GitHub</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
}

function KpiTile({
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
        border: "1px solid var(--outline-soft)",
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
