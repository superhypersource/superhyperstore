"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, MapPin, Users } from "lucide-react";
import type { DeveloperProfile, RepoSummary } from "@/lib/types";
import { formatCompactNumber } from "@/lib/format";
import { RepoCard } from "./RepoCard";

export function DeveloperView({ username }: { username: string }) {
  const [profile, setProfile] = useState<DeveloperProfile | null>(null);
  const [repos, setRepos] = useState<RepoSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/developer?username=${encodeURIComponent(username)}`,
        );
        if (!res.ok) throw new Error("Developer not found.");
        const data = await res.json();
        if (cancelled) return;
        setProfile(data.profile);
        setRepos(Array.isArray(data.repos) ? data.repos : []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load developer profile.",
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
  }, [username]);

  if (loading) {
    return <div className="komi-panel-flat h-56 animate-pulse" style={{ opacity: 0.6 }} />;
  }

  if (error || !profile) {
    return (
      <div className="space-y-4">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
        <div className="komi-panel-flat p-6 text-sm" style={{ color: "var(--error)" }}>
          {error || "Developer not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline" style={{ color: "var(--fg-muted)" }}>
        <ArrowLeft className="w-4 h-4" />
        <span>Back to catalog</span>
      </Link>

      <section className="komi-panel p-6 flex flex-col sm:flex-row items-start gap-5">
        <div
          className="w-20 h-20 shrink-0 overflow-hidden flex items-center justify-center font-display text-3xl"
          style={{
            backgroundColor: "var(--surface-well)",
            border: "var(--border-panel) solid var(--outline)",
            borderRadius: "var(--radius-control)",
          }}
        >
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.login}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span>{profile.login.slice(0, 1)}</span>
          )}
        </div>

        <div className="flex-1 space-y-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl leading-tight">
                {profile.name || profile.login}
              </h1>
              <div className="text-sm font-mono-code" style={{ color: "var(--fg-muted)" }}>
                @{profile.login}
              </div>
            </div>
            <a
              href={profile.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="komi-btn-secondary h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
          </div>

          {profile.bio && (
            <p className="text-sm leading-relaxed max-w-2xl" style={{ color: "var(--fg-muted)" }}>
              {profile.bio}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono-code pt-1" style={{ color: "var(--fg-muted)" }}>
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              {formatCompactNumber(profile.followers)} followers
            </span>
            <span>{profile.publicRepos} public repos</span>
            {profile.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {profile.location}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl">Repositories ({repos.length})</h2>
        {repos.length === 0 ? (
          <div className="komi-panel-flat p-6 text-sm" style={{ color: "var(--fg-muted)" }}>
            No public repositories available.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {repos.map((repo) => (
              <RepoCard key={`${repo.id}-${repo.fullName}`} repo={repo} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
