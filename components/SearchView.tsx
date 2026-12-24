"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Globe, Search } from "lucide-react";
import type { RepoSummary } from "@/lib/types";
import { useStore } from "@/lib/store-context";
import { buildRepoDetailHref, parseRepositoryUrl } from "@/lib/repo-parser";
import { RepoCard } from "./RepoCard";

export function SearchView() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const { platform, forgejoHosts, isHidden } = useStore();

  const [query, setQuery] = useState(initialQuery);
  const [host, setHost] = useState("github.com");
  const [sort, setSort] = useState("best");
  const [results, setResults] = useState<RepoSummary[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const parsedUrl = parseRepositoryUrl(query, forgejoHosts);
  const availableHosts = ["github.com", ...forgejoHosts.filter((h) => h !== "github.com")];

  const runSearch = async (q: string, targetHost: string, targetSort: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults([]);
      setTotal(null);
      setSearched(false);
      return;
    }
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const qs = new URLSearchParams({
        q: trimmed,
        host: targetHost,
        sort: targetSort,
      });
      if (platform !== "All" && targetHost === "github.com") {
        qs.set("platform", platform);
      }
      const res = await fetch(`/api/search?${qs.toString()}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Search failed.");
      }
      const data = await res.json();
      setResults(Array.isArray(data.items) ? data.items : []);
      setTotal(typeof data.total === "number" ? data.total : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search request failed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      runSearch(initialQuery, host, sort);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query, host, sort);
  };

  const visible = results.filter(
    (repo) => !isHidden(repo.owner.login, repo.name, repo.sourceHost),
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl leading-tight">
          Search &amp; Multi-Forge Lookup
        </h1>
        <p className="text-sm" style={{ color: "var(--fg-muted)" }}>
          Search GitHub, Codeberg, and custom Forgejo instances, or paste a direct repository URL.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="shs-panel p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: "var(--fg-muted)" }}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search e.g. local-ai, Obtainium, or https://codeberg.org/owner/repo"
              className="shs-input w-full h-11 pl-10 pr-4 text-sm"
            />
          </div>
          <button
            type="submit"
            className="shs-btn-primary shs-tap h-11 px-6 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            Search
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Globe className="w-3.5 h-3.5" style={{ color: "var(--fg-muted)" }} />
            <label htmlFor="forge-host" className="font-semibold" style={{ color: "var(--fg-muted)" }}>
              Forge:
            </label>
            <select
              id="forge-host"
              value={host}
              onChange={(e) => {
                setHost(e.target.value);
                if (query.trim()) runSearch(query, e.target.value, sort);
              }}
              className="shs-input h-8 px-2.5 text-xs font-semibold cursor-pointer"
            >
              {availableHosts.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>

          {host === "github.com" && (
            <div className="flex items-center gap-2">
              <label htmlFor="search-sort" className="font-semibold" style={{ color: "var(--fg-muted)" }}>
                Sort:
              </label>
              <select
                id="search-sort"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  if (query.trim()) runSearch(query, host, e.target.value);
                }}
                className="shs-input h-8 px-2.5 text-xs font-semibold cursor-pointer"
              >
                <option value="best">Best match</option>
                <option value="stars">Most stars</option>
                <option value="downloads">Most downloads</option>
                <option value="updated">Recently updated</option>
              </select>
            </div>
          )}
        </div>
      </form>

      {parsedUrl && (
        <Link
          href={buildRepoDetailHref(parsedUrl.owner, parsedUrl.repo, parsedUrl.host)}
          className="shs-card-interactive p-4 flex items-center justify-between gap-4"
        >
          <div>
            <div className="text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
              Detected {parsedUrl.sourceKind === "github" ? "GitHub" : "Forgejo"} repository URL
            </div>
            <div className="font-bold text-base">
              {parsedUrl.owner}/{parsedUrl.repo} ({parsedUrl.host})
            </div>
          </div>
          <span className="shs-btn-primary h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
            <span>Open App Page</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="shs-panel-flat h-40 animate-pulse" style={{ opacity: 0.6 }} />
          ))}
        </div>
      ) : error ? (
        <div className="shs-panel-flat p-5 text-sm" style={{ color: "var(--error)" }}>
          {error}
        </div>
      ) : searched && visible.length === 0 ? (
        <div className="shs-panel-flat p-8 text-center text-sm" style={{ color: "var(--fg-muted)" }}>
          No repositories matched &ldquo;{query}&rdquo; on {host}.
        </div>
      ) : visible.length > 0 ? (
        <div className="space-y-4">
          <div className="text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
            Showing {visible.length}
            {total && total > visible.length ? ` of ${total}` : ""} results on {host}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visible.map((repo) => (
              <RepoCard key={`${repo.id}-${repo.fullName}`} repo={repo} />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            Suggested queries
          </div>
          <div className="flex flex-wrap gap-2">
            {["Obtainium", "LocalSend", "Fossify", "Mihon", "Termux", "Blender"].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setQuery(term);
                  runSearch(term, host, sort);
                }}
                className="shs-btn-secondary shs-tap h-8 px-3 text-xs font-semibold cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
