"use client";

import React from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bookmark,
  ChevronRight,
  Clock,
  Download,
  Layers,
  Star,
} from "lucide-react";
import type { RepoSummary } from "@/lib/types";
import { formatCompactNumber, formatRelativeDate } from "@/lib/format";
import { buildRepoDetailHref } from "@/lib/repo-parser";
import { useStore } from "@/lib/store-context";
import { suggestRuntimeForPlatforms } from "@/lib/merge-workflow";
import { platformLabel } from "./PlatformIcon";

export function RepoCard({
  repo,
  rank,
  verified,
  litemode,
}: {
  repo: RepoSummary;
  rank?: number;
  verified?: boolean;
  litemode?: boolean;
}) {
  const {
    isFavourite,
    toggleFavourite,
    isInBundle,
    addBundleModule,
    removeBundleModule,
  } = useStore();
  const faved = isFavourite(repo.owner.login, repo.name, repo.sourceHost);
  const inBundle = isInBundle(repo.fullName);
  const href = buildRepoDetailHref(repo.owner.login, repo.name, repo.sourceHost);
  const isVerified = verified ?? repo.stargazersCount >= 5000;
  const isLite =
    litemode ??
    Boolean(
      repo.topics.some((t) => t.toLowerCase().includes("lite")) ||
        repo.description?.toLowerCase().includes("lightweight") ||
        repo.description?.toLowerCase().includes("tiny"),
    );

  const handleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavourite({
      owner: repo.owner.login,
      repo: repo.name,
      fullName: repo.fullName,
      description: repo.description,
      avatarUrl: repo.owner.avatarUrl,
      stargazersCount: repo.stargazersCount,
      language: repo.language,
      sourceHost: repo.sourceHost,
      latestReleaseTag: repo.latestReleaseTag,
      savedAt: Date.now(),
    });
  };

  const handleToggleMerge = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (inBundle) {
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
  };

  return (
    <Link href={href} className="komi-card-interactive p-4 flex flex-col gap-3 h-full group">
      <div className="flex items-start gap-3.5">
        {/* Square monogram / avatar box matching React_Artifact PDF */}
        <div
          className="w-12 h-12 shrink-0 overflow-hidden flex items-center justify-center font-display text-2xl leading-none"
          style={{
            backgroundColor: "var(--surface)",
            border: "var(--border-panel) solid var(--outline)",
            borderRadius: "var(--radius-control)",
            color: "var(--fg)",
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
            <span>{repo.name.slice(0, 1).toUpperCase()}</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            {typeof rank === "number" && (
              <span
                className="font-display text-lg leading-none tabular-nums shrink-0"
                style={{ color: rank <= 3 ? "var(--primary)" : "var(--fg-muted)" }}
              >
                {rank}.
              </span>
            )}
            <h3 className="font-display text-lg leading-tight truncate">
              {repo.name}
            </h3>
            {isVerified && (
              <BadgeCheck
                className="w-4 h-4 shrink-0"
                style={{ color: "var(--primary)" }}
                aria-label="Verified open-source project"
              />
            )}
          </div>
          <div
            className="text-xs truncate mt-0.5"
            style={{ color: "var(--fg-muted)" }}
          >
            @{repo.owner.login}
            {repo.language ? ` · ${repo.language}` : ""}
            {repo.sourceHost && repo.sourceHost !== "github.com"
              ? ` · ${repo.sourceHost}`
              : ""}
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleMerge}
            aria-label={inBundle ? "Remove from Merge bundle" : "Add to Merge bundle"}
            title={inBundle ? "In Merge bundle" : "Add to Merge bundle"}
            className="w-7 h-7 inline-flex items-center justify-center cursor-pointer transition-colors hover:opacity-80"
            style={{
              color: inBundle ? "var(--primary)" : "var(--fg-muted)",
              borderRadius: "var(--radius-control)",
            }}
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFav}
            aria-label={faved ? "Remove from favourites" : "Save to favourites"}
            className="w-7 h-7 inline-flex items-center justify-center cursor-pointer transition-colors hover:opacity-80"
            style={{
              color: faved ? "var(--primary)" : "var(--fg-muted)",
              borderRadius: "var(--radius-control)",
            }}
          >
            <Bookmark className="w-3.5 h-3.5" fill={faved ? "currentColor" : "none"} />
          </button>
        </div>
      </div>

      <p
        className="text-sm leading-snug line-clamp-2 flex-1"
        style={{ color: "var(--fg-muted)" }}
      >
        {repo.description || "Open-source release repository."}
      </p>

      {/* Platform + LITEMODE boxes matching React_Artifact PDF */}
      {(repo.availablePlatforms.length > 0 || isLite) && (
        <div className="flex flex-wrap gap-1.5">
          {repo.availablePlatforms.slice(0, 4).map((p) => (
            <span
              key={p}
              className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={{
                border: "var(--border-chip) solid var(--outline)",
                borderRadius: "var(--radius-control)",
                backgroundColor: "var(--surface)",
                color: "var(--fg)",
              }}
            >
              {platformLabel(p)}
            </span>
          ))}
          {isLite && (
            <span
              className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={{
                border: "var(--border-chip) solid var(--outline-soft)",
                borderRadius: "var(--radius-control)",
                backgroundColor: "var(--surface-well)",
                color: "var(--fg-muted)",
              }}
            >
              Litemode
            </span>
          )}
        </div>
      )}

      {/* Dashed divider & Cobalt READ > footer matching React_Artifact PDF */}
      <div
        className="pt-2.5 flex items-center justify-between gap-2 text-xs font-mono-code"
        style={{ borderTop: "1.5px dashed var(--divider)" }}
      >
        <div
          className="flex items-center gap-2.5 flex-wrap"
          style={{ color: "var(--fg-muted)" }}
        >
          <span
            className="inline-flex items-center gap-1 font-bold"
            style={{ color: "var(--fg)" }}
          >
            <Star className="w-3.5 h-3.5" style={{ color: "var(--primary)" }} fill="currentColor" />
            {formatCompactNumber(repo.stargazersCount)}
          </span>
          {repo.downloadCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <Download className="w-3.5 h-3.5" />
              {formatCompactNumber(repo.downloadCount)}
            </span>
          )}
          {repo.updatedAt && (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatRelativeDate(repo.updatedAt)}
            </span>
          )}
        </div>

        <span
          className="inline-flex items-center gap-0.5 font-display text-xs tracking-wider shrink-0 transition-transform group-hover:translate-x-0.5"
          style={{ color: "var(--primary)" }}
        >
          <span>READ</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}
