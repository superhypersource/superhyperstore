"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Network, RefreshCw, Search, ShieldCheck, TrendingUp } from "lucide-react";
import type {
  DiscoveryPlatform,
  FeedCategory,
  RepoSummary,
  SponsorSlot,
  SuperHyperAppManifest,
} from "@/lib/types";
import { useStore } from "@/lib/store-context";
import { SponsorBannerCard } from "./SponsorBannerCard";
import { RegistryAppCard } from "./RegistryAppCard";
import { RepoCard } from "./RepoCard";
import { RuntimeBridgeModal } from "./RuntimeBridgeModal";
import { platformLabel } from "./PlatformIcon";

const RAM_FILTERS = [
  { label: "All RAM", value: 0 },
  { label: "≤ 1 GB", value: 1024 },
  { label: "≤ 2 GB", value: 2048 },
  { label: "≤ 4 GB", value: 4096 },
  { label: "≤ 8 GB", value: 8192 },
];

const PLATFORM_OPTIONS: DiscoveryPlatform[] = [
  "All",
  "Android",
  "Windows",
  "Macos",
  "Linux",
];

type ExploreChip = FeedCategory | "Verified" | "Litemode";

const EXPLORE_CHIPS: Array<{ id: ExploreChip; label: string }> = [
  { id: "All", label: "ALL" },
  { id: "Ai", label: "AI" },
  { id: "Privacy", label: "PRIVACY" },
  { id: "Networking", label: "NETWORKING" },
  { id: "Media", label: "MEDIA" },
  { id: "Verified", label: "VERIFIED" },
  { id: "Litemode", label: "LITEMODE" },
  { id: "Tools", label: "TOOLS" },
];

export function ExploreView() {
  const {
    platform,
    setPlatform,
    category,
    setCategory,
    maxRamMb,
    setMaxRamMb,
    isHidden,
    theme,
  } = useStore();

  const [liveTrending, setLiveTrending] = useState(true);
  const [chip, setChip] = useState<ExploreChip>(category);

  const [registryApps, setRegistryApps] = useState<SuperHyperAppManifest[]>([]);
  const [sponsors, setSponsors] = useState<SponsorSlot[]>([]);
  const [registryLoading, setRegistryLoading] = useState(true);
  const [registryError, setRegistryError] = useState<string | null>(null);

  const [feed, setFeed] = useState<RepoSummary[]>([]);
  const [feedPage, setFeedPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedLoadingMore, setFeedLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  const [selectedRuntimeApp, setSelectedRuntimeApp] =
    useState<SuperHyperAppManifest | null>(null);

  // Keep local chip synced with sidebar category changes
  useEffect(() => {
    setChip(category);
  }, [category]);

  const loadRegistry = async (ramLimit: number) => {
    setRegistryLoading(true);
    setRegistryError(null);
    try {
      const qs = ramLimit > 0 ? `?maxRamMb=${ramLimit}` : "";
      const res = await fetch(`/api/registry${qs}`);
      if (!res.ok) throw new Error("Failed to load registry");
      const data = await res.json();
      setRegistryApps(Array.isArray(data.apps) ? data.apps : []);
      setSponsors(Array.isArray(data.sponsors) ? data.sponsors : []);
    } catch {
      setRegistryError("Could not load the SuperHyperStore CDN registry.");
    } finally {
      setRegistryLoading(false);
    }
  };

  const loadFeed = async (page: number, append: boolean) => {
    if (append) {
      setFeedLoadingMore(true);
    } else {
      setFeedLoading(true);
    }
    setFeedError(null);
    try {
      const effectiveCategory =
        chip === "Verified" || chip === "Litemode" ? "All" : chip;
      const qs = new URLSearchParams({
        mode: liveTrending ? "trending" : "charts",
        sort: "stars",
        page: String(page),
        limit: "18",
      });
      if (platform !== "All") qs.set("platform", platform);
      if (effectiveCategory !== "All") qs.set("category", effectiveCategory);

      const res = await fetch(`/api/feed?${qs.toString()}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to fetch feed");
      }
      const data = await res.json();
      const items: RepoSummary[] = Array.isArray(data.items) ? data.items : [];
      setFeed((prev) => (append ? [...prev, ...items] : items));
      setFeedPage(page);
      setHasMore(Boolean(data.hasMore));
    } catch (err) {
      setFeedError(
        err instanceof Error
          ? err.message
          : "Failed to fetch from GitHub. Try again.",
      );
    } finally {
      setFeedLoading(false);
      setFeedLoadingMore(false);
    }
  };

  useEffect(() => {
    loadRegistry(maxRamMb);
  }, [maxRamMb]);

  useEffect(() => {
    loadFeed(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platform, chip, liveTrending]);

  const handleChipClick = (id: ExploreChip) => {
    setChip(id);
    if (id !== "Verified" && id !== "Litemode") {
      setCategory(id);
    } else {
      setCategory("All");
    }
  };

  const visibleFeed = feed.filter((repo) => {
    if (isHidden(repo.owner.login, repo.name, repo.sourceHost)) return false;
    if (chip === "Verified") return repo.stargazersCount >= 5000;
    if (chip === "Litemode") {
      return (
        repo.topics.some((t) => t.toLowerCase().includes("lite")) ||
        repo.description?.toLowerCase().includes("lightweight") ||
        repo.description?.toLowerCase().includes("tiny") ||
        repo.description?.toLowerCase().includes("offline")
      );
    }
    return true;
  });

  const isBlueprint = theme.personality === "blueprint";
  const animateProps =
    theme.motion === "none"
      ? {}
      : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2 } };

  return (
    <motion.div {...animateProps} className="space-y-6">
      {/* Original SuperHyperStore Brand Masthead */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src={
              theme.mode === "dark" || theme.mode === "oled"
                ? "/hyperstore-logo-dark.jpg"
                : "/hyperstore-logo.jpg"
            }
            alt="SuperHyperStore logo"
            className="w-12 h-12 sm:w-14 sm:h-14 object-cover shrink-0"
            style={{
              borderRadius: isBlueprint ? "6px" : "14px",
              border: "1px solid var(--outline)",
            }}
          />
          <div className="min-w-0">
            <h1 className="font-display text-3xl sm:text-4xl leading-none tracking-tight">
              <span>Super</span>
              <span style={{ color: "var(--primary)" }}>Hyper</span>
              <span>Store</span>
            </h1>
            <p
              className="text-xs sm:text-sm mt-1"
              style={{ color: "var(--fg-muted)" }}
            >
              Open-source apps, live releases &amp; multi-forge discovery
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/search"
            aria-label="Search apps"
            className="shs-btn-secondary shs-tap w-10 h-10 inline-flex items-center justify-center shrink-0"
          >
            <Search className="w-4 h-4" />
          </Link>

          <select
            aria-label="Filter by platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value as DiscoveryPlatform)}
            className="shs-input shs-tap h-10 px-3 text-sm font-semibold cursor-pointer min-w-[120px]"
            style={{ boxShadow: "var(--shadow-control)" }}
          >
            {PLATFORM_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {platformLabel(p)}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* LIVE GITHUB TRENDING toggle bar matching React_Artifact PDF */}
      <section className="shs-panel px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <TrendingUp className="w-4 h-4 shrink-0" style={{ color: "var(--fg)" }} />
          <span className="font-display text-base sm:text-lg tracking-wide truncate">
            LIVE GITHUB TRENDING
          </span>
          <Link
            href="/trending"
            className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap hover:underline"
            style={{ color: "var(--primary)" }}
          >
            Open trending page
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={liveTrending}
          aria-label="Toggle Live GitHub Trending"
          onClick={() => setLiveTrending((v) => !v)}
          className="shs-tap relative inline-flex items-center w-14 h-7 cursor-pointer shrink-0 transition-colors"
          style={{
            backgroundColor: liveTrending ? "var(--primary)" : "var(--surface)",
            border: "var(--border-control) solid var(--outline)",
            borderRadius: "var(--radius-control)",
          }}
        >
          <span
            className="block w-5 h-4 transition-transform"
            style={{
              backgroundColor: liveTrending ? "var(--on-primary)" : "var(--surface)",
              border: "2px solid var(--outline)",
              transform: liveTrending ? "translateX(28px)" : "translateX(4px)",
            }}
          />
        </button>
      </section>

      {/* Category Filter Strip */}
      <section className="flex items-center gap-2 overflow-x-auto pb-1">
        {EXPLORE_CHIPS.map((c) => {
          const active = chip === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => handleChipClick(c.id)}
              className="shs-tap px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor: active ? "var(--primary)" : "var(--surface)",
                color: active ? "var(--on-primary)" : "var(--fg-muted)",
                border: `1px solid ${active ? "var(--primary)" : "var(--outline)"}`,
                borderRadius: "var(--radius-control)",
              }}
            >
              {c.label}
            </button>
          );
        })}
      </section>

      {/* Zero-tracking Sponsor Banner from sponsors.json */}
      {sponsors.length > 0 && (
        <section className="space-y-3">
          {sponsors.map((slot) => (
            <SponsorBannerCard key={slot.id} slot={slot} />
          ))}
        </section>
      )}

      {/* Live Open-Source App Feed */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
            {liveTrending ? "Live GitHub Trending" : "Top Starred Catalog"} ·{" "}
            {platformLabel(platform)} · {chip}
          </div>
          <button
            type="button"
            onClick={() => loadFeed(1, false)}
            className="shs-btn-secondary shs-tap h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {feedLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="shs-panel-flat h-48 animate-pulse"
                style={{ opacity: 0.6 }}
              />
            ))}
          </div>
        ) : feedError ? (
          <div className="shs-panel-flat p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm" style={{ color: "var(--error)" }}>
              {feedError}
            </p>
            <button
              type="button"
              onClick={() => loadFeed(1, false)}
              className="shs-btn-primary h-9 px-4 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Try again
            </button>
          </div>
        ) : visibleFeed.length === 0 ? (
          <div className="shs-panel-flat p-8 text-center text-sm" style={{ color: "var(--fg-muted)" }}>
            No repositories found for this filter combination.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleFeed.map((repo) => (
                <RepoCard key={`${repo.id}-${repo.fullName}`} repo={repo} />
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  disabled={feedLoadingMore}
                  onClick={() => loadFeed(feedPage + 1, true)}
                  className="shs-btn-secondary h-10 px-6 text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {feedLoadingMore ? "Loading..." : "Load more apps"}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Connected superhypersource Organization Landing Banner */}
      <section className="shs-panel p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className="w-10 h-10 flex items-center justify-center shrink-0"
            style={{
              backgroundColor: "var(--primary)",
              color: "var(--on-primary)",
              border: "var(--border-chip) solid var(--outline)",
              borderRadius: "var(--radius-control)",
            }}
          >
            <Network className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl leading-tight">
              superhypersource Ecosystem Hub
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>
              10 superhypersource + 31 1nsharma-labs repos, live releases, ALM control plane, and copy-ready setup.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center flex-wrap">
          <Link
            href="/alm"
            className="shs-btn-secondary shs-tap h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ALM Control</span>
          </Link>
          <Link
            href="/org"
            className="shs-btn-primary shs-tap h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Open Org Hub</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* SuperHyperStore CDN Registry Section */}
      <section className="space-y-4 pt-4 border-t shs-divider">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl leading-tight">
              CDN Registry Catalog
            </h2>
            <p className="text-xs mt-1" style={{ color: "var(--fg-muted)" }}>
              Verified manifests from superhypersource/superhyperstore-registry
            </p>
          </div>

          <div
            className="flex items-center gap-1 p-1 overflow-x-auto"
            style={{
              backgroundColor: "var(--surface-well)",
              border: "var(--border-chip) solid var(--outline)",
              borderRadius: "var(--radius-control)",
            }}
          >
            {RAM_FILTERS.map((opt) => {
              const active = maxRamMb === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMaxRamMb(opt.value)}
                  className="shs-tap px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: active ? "var(--primary)" : "transparent",
                    color: active ? "var(--on-primary)" : "var(--fg-muted)",
                    borderRadius: "calc(var(--radius-control) - 2px)",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {registryLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="shs-panel-flat h-48 p-5 animate-pulse"
                style={{ opacity: 0.6 }}
              />
            ))}
          </div>
        ) : registryError ? (
          <div className="shs-panel-flat p-5 flex items-center justify-between gap-4 text-sm">
            <span style={{ color: "var(--error)" }}>{registryError}</span>
            <button
              type="button"
              onClick={() => loadRegistry(maxRamMb)}
              className="shs-btn-secondary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        ) : registryApps.length === 0 ? (
          <div className="shs-panel-flat p-6 text-sm" style={{ color: "var(--fg-muted)" }}>
            No CDN registry apps match the selected RAM tier.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {registryApps.map((app) => (
              <RegistryAppCard
                key={app.packageId}
                app={app}
                onOpenRuntime={setSelectedRuntimeApp}
              />
            ))}
          </div>
        )}
      </section>

      <RuntimeBridgeModal
        app={selectedRuntimeApp}
        onClose={() => setSelectedRuntimeApp(null)}
      />
    </motion.div>
  );
}
