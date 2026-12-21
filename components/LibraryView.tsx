"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Download,
  Globe,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { useStore } from "@/lib/store-context";
import { BUNDLED_MIRRORS } from "@/lib/mirrors";
import { buildRepoDetailHref } from "@/lib/repo-parser";
import { isVersionNewer } from "@/lib/version-math";
import { formatCompactNumber, formatRelativeDate } from "@/lib/format";
import type { MirrorConfig, SavedRepoRef } from "@/lib/types";

type LibTab = "tracked" | "favourites" | "starred" | "recent" | "mirrors" | "forges";

function SavedRepoList({
  items,
  emptyMessage,
}: {
  items: SavedRepoRef[];
  emptyMessage: string;
}) {
  if (items.length === 0) {
    return (
      <div className="komi-panel-flat p-8 text-center text-sm" style={{ color: "var(--fg-muted)" }}>
        {emptyMessage}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((item) => (
        <Link
          key={`${item.sourceHost || "github.com"}:${item.fullName}`}
          href={buildRepoDetailHref(item.owner, item.repo, item.sourceHost)}
          className="komi-card-interactive p-4 flex flex-col gap-2"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 shrink-0 overflow-hidden flex items-center justify-center font-display text-sm"
              style={{
                backgroundColor: "var(--surface-well)",
                border: "var(--border-chip) solid var(--outline)",
                borderRadius: "var(--radius-control)",
              }}
            >
              {item.avatarUrl ? (
                <img
                  src={item.avatarUrl}
                  alt={item.owner}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{item.repo.slice(0, 1)}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">{item.repo}</div>
              <div className="text-xs truncate" style={{ color: "var(--fg-muted)" }}>
                {item.owner}
                {item.sourceHost && item.sourceHost !== "github.com"
                  ? ` · ${item.sourceHost}`
                  : ""}
              </div>
            </div>
          </div>
          <p className="text-xs line-clamp-2" style={{ color: "var(--fg-muted)" }}>
            {item.description || "Open-source release repository."}
          </p>
          <div className="text-xs font-mono-code flex items-center gap-2 pt-1 mt-auto" style={{ color: "var(--fg-muted)" }}>
            <span className="inline-flex items-center gap-1">
              <Star className="w-3 h-3" />
              {formatCompactNumber(item.stargazersCount)}
            </span>
            {item.latestReleaseTag && <span>· {item.latestReleaseTag}</span>}
            <span className="ml-auto">{formatRelativeDate(new Date(item.savedAt).toISOString())}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function LibraryView() {
  const {
    favourites,
    starred,
    recentlyViewed,
    trackedApps,
    trackApp,
    removeTrackedApp,
    importObtainiumJson,
    exportObtainiumJson,
    activeMirrorId,
    setActiveMirrorId,
    forgejoHosts,
    addForgejoHost,
    removeForgejoHost,
  } = useStore();

  const [tab, setTab] = useState<LibTab>("tracked");
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [importText, setImportText] = useState("");
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [newHost, setNewHost] = useState("");
  const [mirrors, setMirrors] = useState<MirrorConfig[]>(BUNDLED_MIRRORS);
  const [probingMirror, setProbingMirror] = useState<string | null>(null);

  const handleCheckUpdates = async () => {
    setCheckingUpdates(true);
    try {
      for (const app of trackedApps) {
        const qs = new URLSearchParams({ owner: app.owner, repo: app.repo });
        if (app.sourceHost && app.sourceHost !== "github.com") {
          qs.set("host", app.sourceHost);
        }
        const res = await fetch(`/api/repo?${qs.toString()}`);
        if (!res.ok) continue;
        const data = await res.json();
        const latestTag =
          data.releases?.[0]?.tagName ?? data.repo?.latestReleaseTag ?? null;
        if (latestTag) {
          const newer = isVersionNewer(latestTag, app.installedVersion);
          trackApp({
            ...app,
            latestVersion: latestTag,
            updateAvailable: newer && app.skippedVersion !== latestTag,
            lastCheckedAt: Date.now(),
          });
        }
      }
    } finally {
      setCheckingUpdates(false);
    }
  };

  const handleExport = () => {
    const json = exportObtainiumJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "superhyperstore-obtainium-export.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const res = importObtainiumJson(importText);
    if (res.error) {
      setImportNotice(res.error);
    } else {
      setImportNotice(`Imported ${res.imported} apps (${res.skipped} skipped).`);
      setImportText("");
    }
  };

  const handleProbeMirror = async (mirrorId: string) => {
    setProbingMirror(mirrorId);
    try {
      const res = await fetch("/api/mirrors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mirrorId }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setMirrors((prev) =>
        prev.map((m) =>
          m.id === mirrorId
            ? {
                ...m,
                status: data.status,
                latencyMs: data.latencyMs,
                lastCheckedAt: Date.now(),
              }
            : m,
        ),
      );
    } finally {
      setProbingMirror(null);
    }
  };

  const tabs: Array<{ id: LibTab; label: string }> = [
    { id: "tracked", label: `Library (${trackedApps.length})` },
    { id: "favourites", label: `Saved (${favourites.length})` },
    { id: "starred", label: `Starred (${starred.length})` },
    { id: "recent", label: `Recent (${recentlyViewed.length})` },
    { id: "mirrors", label: "Mirrors" },
    { id: "forges", label: `Forges (${forgejoHosts.length})` },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl leading-tight">
          You &amp; Library
        </h1>
        <p className="text-sm" style={{ color: "var(--fg-muted)" }}>
          Local library stored in your browser. Track updates, manage Obtainium backups, probe download mirrors, and configure Forgejo hosts.
        </p>
      </div>

      {/* Tabs */}
      <div
        className="flex items-center gap-1 p-1 overflow-x-auto"
        style={{
          backgroundColor: "var(--surface-well)",
          border: "var(--border-chip) solid var(--outline)",
          borderRadius: "var(--radius-control)",
        }}
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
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

      {tab === "tracked" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={checkingUpdates || trackedApps.length === 0}
              onClick={handleCheckUpdates}
              className="komi-btn-primary h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdates ? "animate-spin" : ""}`} />
              <span>{checkingUpdates ? "Checking..." : "Check updates"}</span>
            </button>

            <button
              type="button"
              disabled={trackedApps.length === 0}
              onClick={handleExport}
              className="komi-btn-secondary h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Obtainium JSON</span>
            </button>
          </div>

          {trackedApps.length === 0 ? (
            <div className="komi-panel-flat p-8 text-center text-sm space-y-2" style={{ color: "var(--fg-muted)" }}>
              <Bookmark className="w-6 h-6 mx-auto opacity-60" />
              <p>No apps tracked yet. Open any repository page and click &ldquo;Track in Library&rdquo;.</p>
            </div>
          ) : (
            <div className="divide-y komi-divider komi-panel-flat">
              {trackedApps.map((app) => (
                <div
                  key={app.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <Link
                      href={buildRepoDetailHref(app.owner, app.repo, app.sourceHost)}
                      className="font-bold text-sm hover:underline"
                    >
                      {app.fullName}
                    </Link>
                    <div className="text-xs font-mono-code mt-0.5" style={{ color: "var(--fg-muted)" }}>
                      Installed: {app.installedVersion}
                      {app.latestVersion && ` · Latest: ${app.latestVersion}`}
                      {app.updateAvailable && (
                        <span style={{ color: "var(--primary)" }}> · Update available</span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeTrackedApp(app.id)}
                    className="komi-btn-secondary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Obtainium Import */}
          <div className="komi-panel-flat p-5 space-y-3">
            <h2 className="font-display text-lg flex items-center gap-2">
              <Upload className="w-4 h-4" />
              <span>Import Obtainium JSON</span>
            </h2>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={4}
              placeholder='Paste Obtainium backup JSON ({ "apps": [...] })'
              className="komi-input w-full p-3 text-xs font-mono-code"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleImport}
                className="komi-btn-secondary h-9 px-4 text-xs font-semibold cursor-pointer"
              >
                Import Apps
              </button>
              {importNotice && (
                <span className="text-xs" style={{ color: "var(--fg-muted)" }}>
                  {importNotice}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "favourites" && (
        <SavedRepoList
          items={favourites}
          emptyMessage="No saved apps yet. Click the bookmark icon on any app card to save it here."
        />
      )}

      {tab === "starred" && (
        <SavedRepoList
          items={starred}
          emptyMessage="No locally starred repositories yet."
        />
      )}

      {tab === "recent" && (
        <SavedRepoList
          items={recentlyViewed}
          emptyMessage="Apps you view will appear here."
        />
      )}

      {tab === "mirrors" && (
        <div className="space-y-3">
          <p className="text-xs" style={{ color: "var(--fg-muted)" }}>
            Select a preferred download mirror for GitHub release assets, or test reachability from the server.
          </p>
          <div className="komi-panel-flat divide-y komi-divider">
            {mirrors.map((m) => {
              const selected = activeMirrorId === m.id;
              return (
                <div
                  key={m.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm flex items-center gap-2">
                      <span>{m.name}</span>
                      {selected && (
                        <span className="text-xs font-mono-code" style={{ color: "var(--primary)" }}>
                          (Active)
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-mono-code mt-0.5" style={{ color: "var(--fg-muted)" }}>
                      {m.type} · {m.trafficKinds.join(", ")}
                      {m.status && m.status !== "UNKNOWN" && (
                        <span>
                          {" "}
                          · {m.status}
                          {typeof m.latencyMs === "number" ? ` (${m.latencyMs} ms)` : ""}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={probingMirror === m.id}
                      onClick={() => handleProbeMirror(m.id)}
                      className="komi-btn-secondary h-8 px-3 text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {probingMirror === m.id ? "Testing..." : "Test"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveMirrorId(m.id)}
                      className={`${
                        selected ? "komi-btn-primary" : "komi-btn-secondary"
                      } h-8 px-3 text-xs font-semibold cursor-pointer`}
                    >
                      {selected ? "Selected" : "Use"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "forges" && (
        <div className="space-y-4">
          <div className="komi-panel-flat p-4 flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newHost}
              onChange={(e) => setNewHost(e.target.value)}
              placeholder="e.g. git.disroot.org or codeberg.org"
              className="komi-input flex-1 h-9 px-3 text-sm font-mono-code"
            />
            <button
              type="button"
              onClick={() => {
                addForgejoHost(newHost);
                setNewHost("");
              }}
              className="komi-btn-primary h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Forgejo Host</span>
            </button>
          </div>

          <div className="komi-panel-flat divide-y komi-divider">
            {forgejoHosts.map((h) => (
              <div key={h} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm font-mono-code font-semibold">
                  <Globe className="w-4 h-4" />
                  <span>{h}</span>
                </div>
                <button
                  type="button"
                  onClick={() => removeForgejoHost(h)}
                  className="komi-btn-secondary h-8 px-3 text-xs font-semibold cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
