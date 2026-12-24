"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Flame,
  RefreshCw,
  Rocket,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import type { RepoSummary } from "@/lib/types";
import { formatCompactNumber } from "@/lib/format";
import { useStore } from "@/lib/store-context";
import { RepoCard } from "./RepoCard";

type TrendingSort = "popular" | "rising" | "active";

const SORTS: Array<{ id: TrendingSort; label: string; hint: string }> = [
  {
    id: "popular",
    label: "Most Starred",
    hint: "All-time high-star open-source repositories on GitHub",
  },
  {
    id: "rising",
    label: "Rising Fast",
    hint: "Newly created repositories already pulling serious stars",
  },
  {
    id: "active",
    label: "Active & Popular",
    hint: "High-star projects that shipped commits recently",
  },
];

const LANGUAGES = [
  "All",
  "TypeScript",
  "JavaScript",
  "Python",
  "Kotlin",
  "Java",
  "Rust",
  "Go",
  "C++",
  "C#",
  "Swift",
  "Dart",
  "Shell",
  "HTML",
  "CSS",
];

interface TrendingResponse {
  items?: RepoSummary[];
  total?: number;
  page?: number;
  hasMore?: boolean;
  query?: string;
  error?: string;
}

export function TrendingView() {
  const { isHidden } = useStore();
  const [sort, setSort] = useState<TrendingSort>("popular");
  const [language, setLanguage] = useState("All");
  const [items, setItems] = useState<RepoSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState<string | null>(null);
  const requestRef = useRef(0);

  const load = useCallback(
    async (targetPage: number, append: boolean, activeSort: TrendingSort, activeLanguage: string) => {
      const requestId = ++requestRef.current;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({
          sort: activeSort,
          page: String(targetPage),
          limit: "24",
        });
        if (activeLanguage !== "All") qs.set("language", activeLanguage);
        const res = await fetch(`/api/trending?${qs.toString()}`, { cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as TrendingResponse;
        if (requestId !== requestRef.current) return;
        if (!res.ok) {
          throw new Error(data.error || `GitHub trending unavailable (status ${res.status}).`);
        }
        const nextItems = Array.isArray(data.items) ? data.items : [];
        setItems((prev) => (append ? [...prev, ...nextItems] : nextItems));
        setTotal(typeof data.total === "number" ? data.total : nextItems.length);
        setPage(targetPage);
        setHasMore(Boolean(data.hasMore));
        setQuery(data.query || "");
        setLoadedAt(new Date().toLocaleTimeString());
      } catch (err) {
        if (requestId !== requestRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not load GitHub trending repositories. Try again.",
        );
      } finally {
        if (requestId === requestRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    load(1, false, sort, language);
  }, [load, sort, language]);

  const visibleItems = items.filter(
    (repo) => !isHidden(repo.owner.login, repo.name, repo.sourceHost),
  );
  const activeSort = SORTS.find((s) => s.id === sort) || SORTS[0];

  return (
    <div className="space-y-6">
      <section className="shs-panel p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className="w-12 h-12 flex items-center justify-center shrink-0"
            style={{
              backgroundColor: "var(--primary)",
              color: "var(--on-primary)",
              borderRadius: "var(--radius-control)",
            }}
          >
            <Flame className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--primary)" }}>
              Live GitHub Discovery
            </div>
            <h1 className="font-display text-3xl sm:text-4xl leading-tight tracking-tight">
              GitHub Trending
            </h1>
            <p className="text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
              {activeSort.hint}. Open any repo for full SuperHyperStore details, releases,
              favourites, reviews, and Merge tools.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
          <select
            aria-label="Filter trending by language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="shs-input h-10 px-3 text-sm font-semibold cursor-pointer"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang === "All" ? "All languages" : lang}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => load(1, false, sort, language)}
            disabled={loading}
            className="shs-btn-secondary shs-tap h-10 px-4 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </section>

      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          className="flex items-center gap-1 p-1 overflow-x-auto"
          style={{
            backgroundColor: "var(--surface-well)",
            border: "var(--border-chip) solid var(--outline)",
            borderRadius: "var(--radius-control)",
          }}
        >
          {SORTS.map((s) => {
            const active = s.id === sort;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSort(s.id)}
                className="shs-tap px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
                style={{
                  backgroundColor: active ? "var(--primary)" : "transparent",
                  color: active ? "var(--on-primary)" : "var(--fg-muted)",
                  borderRadius: "calc(var(--radius-control) - 2px)",
                }}
              >
                {s.id === "rising" ? (
                  <Sparkles className="w-3.5 h-3.5" />
                ) : s.id === "active" ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <Star className="w-3.5 h-3.5" />
                )}
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs font-mono-code flex-wrap" style={{ color: "var(--fg-muted)" }}>
          {!loading && !error && (
            <span className="inline-flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5" style={{ color: "var(--primary)" }} />
              {formatCompactNumber(total)} matching repositories
            </span>
          )}
          {loadedAt && <span>Updated {loadedAt}</span>}
        </div>
      </section>

      <section className="shs-panel-flat p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
        <div className="flex items-start gap-2.5 min-w-0" style={{ color: "var(--fg-muted)" }}>
          <Rocket className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
          <span>
            Want your own project here?{" "}
            <Link href="/deploy" className="font-semibold underline" style={{ color: "var(--primary)" }}>
              Sign in with GitHub and deploy it as an Android app
            </Link>
            . Repos with an <code>.apk</code> release can also be installed directly from their app page.
          </span>
        </div>
        <Link
          href="/deploy"
          className="shs-btn-secondary shs-tap h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
        >
          Open Deploy
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className="shs-panel-flat h-48 animate-pulse"
              style={{ opacity: 0.6 }}
            />
          ))}
        </div>
      ) : error ? (
        <div className="shs-panel-flat p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm" style={{ color: "var(--error)" }}>
            {error}
          </p>
          <button
            type="button"
            onClick={() => load(1, false, sort, language)}
            className="shs-btn-primary h-9 px-4 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Try again
          </button>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="shs-panel-flat p-8 text-center text-sm" style={{ color: "var(--fg-muted)" }}>
          No trending repositories matched this language filter. Try another language.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleItems.map((repo, idx) => (
              <RepoCard
                key={`${repo.id}-${repo.fullName}`}
                repo={repo}
                rank={idx + 1}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => load(page + 1, true, sort, language)}
                className="shs-btn-secondary shs-tap h-10 px-6 text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {loadingMore ? "Loading more..." : "Load more trending repos"}
              </button>
            </div>
          )}

          {query && (
            <p className="text-[11px] font-mono-code text-center break-all" style={{ color: "var(--fg-muted)" }}>
              GitHub query: {query}
            </p>
          )}
        </>
      )}
    </div>
  );
}
