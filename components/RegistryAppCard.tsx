"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Cpu, Download, ShieldCheck } from "lucide-react";
import type { SuperHyperAppManifest } from "@/lib/types";
import { runtimeTrackLabel } from "@/lib/superhyper";
import { truncateSha } from "@/lib/format";
import { parseRepositoryUrl, buildRepoDetailHref } from "@/lib/repo-parser";

export function RegistryAppCard({
  app,
  onOpenRuntime,
}: {
  app: SuperHyperAppManifest;
  onOpenRuntime: (app: SuperHyperAppManifest) => void;
}) {
  const parsedRepo = app.repoUrl ? parseRepositoryUrl(app.repoUrl) : null;
  const repoDetailHref = parsedRepo
    ? buildRepoDetailHref(parsedRepo.owner, parsedRepo.repo, parsedRepo.host)
    : null;

  return (
    <div className="komi-panel p-5 flex flex-col gap-4 h-full">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div
            className="text-xs font-mono-code flex items-center gap-1.5 flex-wrap mb-1"
            style={{ color: "var(--fg-muted)" }}
          >
            <span>{runtimeTrackLabel(app.runtimeTrack)}</span>
            <span aria-hidden="true">·</span>
            <span>{app.artifactType}</span>
            {app.tokenBadge && (
              <>
                <span aria-hidden="true">·</span>
                <span>{app.tokenBadge}</span>
              </>
            )}
          </div>
          <h3 className="font-display text-xl leading-tight">{app.name}</h3>
          <div className="text-xs font-mono-code mt-0.5" style={{ color: "var(--fg-muted)" }}>
            {app.packageId} · v{app.version}
          </div>
        </div>

        {app.sha256 && (
          <span
            className="inline-flex items-center gap-1 text-xs font-semibold shrink-0"
            style={{ color: "var(--primary)" }}
            title={`SHA-256: ${app.sha256}`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>SHA-256</span>
          </span>
        )}
      </div>

      <p className="text-sm leading-relaxed flex-1" style={{ color: "var(--fg-muted)" }}>
        {app.summary || "Verified manifest from the zero-server SuperHyperStore CDN registry."}
      </p>

      <div
        className="text-xs font-mono-code pt-3 border-t komi-divider flex flex-wrap gap-x-4 gap-y-1"
        style={{ color: "var(--fg-muted)" }}
      >
        {app.minRamMb ? <span>Min RAM: {app.minRamMb} MB</span> : null}
        {app.maxApkMb ? <span>Size budget: {app.maxApkMb} MB</span> : null}
        {app.sourceBuilder ? <span>Builder: {app.sourceBuilder}</span> : null}
        {app.sha256 ? <span>Digest: {truncateSha(app.sha256)}</span> : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onOpenRuntime(app)}
          className="komi-btn-primary h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>Runtime Bridge</span>
        </button>

        {app.downloadUrl && (
          <a
            href={app.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="komi-btn-secondary h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </a>
        )}

        {repoDetailHref && (
          <Link
            href={repoDetailHref}
            className="inline-flex items-center gap-1 text-xs font-semibold ml-auto hover:underline whitespace-nowrap"
            style={{ color: "var(--fg)" }}
          >
            <span>Open Repo</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
