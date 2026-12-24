"use client";

import React, { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { RepoSummary } from "@/lib/types";
import { useStore } from "@/lib/store-context";
import { RepoCard } from "./RepoCard";
import { platformLabel } from "./PlatformIcon";

const SORT_MODES = [
  { id: "stars", label: "Most Starred" },
  { id: "downloads", label: "Most Downloaded" },
  { id: "updated", label: "Recently Updated" },
] as const;

export function ChartsView() {
  const { platform, isHidden } = useStore();
  const [sort, setSort] = useState<(typeof SORT_MODES)[number]["id"]>("stars");
  const [items, setItems] = useState<RepoSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCharts = async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        mode: "charts",
        sort,
        limit: "30",
        q: "release",
      });
      if (platform !== "All") qs.set("platform", platform);
      const res = await fetch(`/api/feed?${qs.toString()}`);
      if (!res.ok) throw new Error("Failed to load charts.");
      const data = await res.json();
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch {
      setError("Could not load top charts. Try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCharts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platform, sort]);

  const visible = items.filter(
    (repo) => !isHidden(repo.owner.login, repo.name, repo.sourceHost),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl leading-tight">
            Top Charts
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
            Ranked open-source releases for {platformLabel(platform)}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            className="flex items-center gap-1 p-1"
            style={{
              backgroundColor: "var(--surface-well)",
              border: "var(--border-chip) solid var(--outline)",
              borderRadius: "var(--radius-control)",
            }}
          >
            {SORT_MODES.map((m) => {
              const active = sort === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSort(m.id)}
                  className="shs-tap px-3 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: active ? "var(--primary)" : "transparent",
                    color: active ? "var(--on-primary)" : "var(--fg-muted)",
                    borderRadius: "calc(var(--radius-control) - 2px)",
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={fetchCharts}
            className="shs-btn-secondary shs-tap h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="shs-panel-flat h-40 animate-pulse" style={{ opacity: 0.6 }} />
          ))}
        </div>
      ) : error ? (
        <div className="shs-panel-flat p-6 flex items-center justify-between gap-4">
          <span className="text-sm" style={{ color: "var(--error)" }}>{error}</span>
          <button
            type="button"
            onClick={fetchCharts}
            className="shs-btn-primary h-9 px-4 text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visible.map((repo, idx) => (
            <RepoCard
              key={`${repo.id}-${repo.fullName}`}
              repo={repo}
              rank={idx + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
