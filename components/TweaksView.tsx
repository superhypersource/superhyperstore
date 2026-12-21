"use client";

import React, { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { useStore } from "@/lib/store-context";
import type {
  AccentId,
  ClassicMode,
  LicenseEntry,
  MangaPaper,
  MotionLevel,
  WhatsNewEntry,
} from "@/lib/types";

const ACCENTS: Array<{ id: AccentId; label: string; swatch: string }> = [
  { id: "crimson", label: "Crimson", swatch: "#D8202A" },
  { id: "cobalt", label: "Cobalt", swatch: "#1F4ED8" },
  { id: "sun", label: "Sun", swatch: "#F5A300" },
  { id: "frost", label: "Frost", swatch: "#88C0D0" },
  { id: "mono", label: "Mono", swatch: "#5E5E5E" },
];

const MANGA_PAPERS: Array<{ id: MangaPaper; label: string }> = [
  { id: "day", label: "Day Paper" },
  { id: "night", label: "Night Ink" },
  { id: "nord", label: "Nord Slate" },
];

const CLASSIC_MODES: Array<{ id: ClassicMode; label: string }> = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "amoled", label: "AMOLED" },
];

const MOTIONS: Array<{ id: MotionLevel; label: string }> = [
  { id: "none", label: "None" },
  { id: "subtle", label: "Subtle" },
  { id: "full", label: "Full" },
];

export function TweaksView() {
  const { theme, updateTheme, resetAllData } = useStore();
  const [whatsNew, setWhatsNew] = useState<WhatsNewEntry[]>([]);
  const [licenses, setLicenses] = useState<LicenseEntry[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    fetch("/data/whatsnew.json")
      .then((r) => r.json())
      .then((d) => setWhatsNew(Array.isArray(d) ? d : []))
      .catch(() => {});
    fetch("/data/licenses.json")
      .then((r) => r.json())
      .then((d) => setLicenses(Array.isArray(d?.libraries) ? d.libraries : []))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl leading-tight">
          Tweaks &amp; Personality
        </h1>
        <p className="text-sm" style={{ color: "var(--fg-muted)" }}>
          Switch between the Manga ink zine design system and Classic tonal rounded UI, using the original repository fonts and color tokens.
        </p>
      </div>

      <section className="komi-panel p-6 space-y-6">
        {/* Personality */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            Design Personality
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => updateTheme({ personality: "manga" })}
              className={`${
                theme.personality === "manga" ? "komi-btn-primary" : "komi-btn-secondary"
              } p-4 text-left cursor-pointer`}
            >
              <div className="font-display text-lg">Manga</div>
              <div className="text-xs opacity-85 mt-0.5">
                Anton + Noto Sans, hard ink borders, offset shadows, Japanese kickers.
              </div>
            </button>
            <button
              type="button"
              onClick={() => updateTheme({ personality: "classic" })}
              className={`${
                theme.personality === "classic" ? "komi-btn-primary" : "komi-btn-secondary"
              } p-4 text-left cursor-pointer`}
            >
              <div className="font-bold text-lg">Classic</div>
              <div className="text-xs opacity-85 mt-0.5">
                Nunito + Geist Mono, soft rounded corners, calm tonal surfaces.
              </div>
            </button>
          </div>
        </div>

        {/* Paper / Mode */}
        <div className="space-y-2.5 pt-4 border-t komi-divider">
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            {theme.personality === "manga" ? "Paper Tone" : "Color Mode"}
          </div>
          <div className="flex flex-wrap gap-2">
            {theme.personality === "manga"
              ? MANGA_PAPERS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => updateTheme({ mangaPaper: p.id })}
                    className={`${
                      theme.mangaPaper === p.id ? "komi-btn-primary" : "komi-btn-secondary"
                    } h-9 px-4 text-xs font-semibold cursor-pointer`}
                  >
                    {p.label}
                  </button>
                ))
              : CLASSIC_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateTheme({ classicMode: m.id })}
                    className={`${
                      theme.classicMode === m.id ? "komi-btn-primary" : "komi-btn-secondary"
                    } h-9 px-4 text-xs font-semibold cursor-pointer`}
                  >
                    {m.label}
                  </button>
                ))}
          </div>
        </div>

        {/* Accent */}
        <div className="space-y-2.5 pt-4 border-t komi-divider">
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            Accent Swatch
          </div>
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((a) => {
              const active = theme.accent === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => updateTheme({ accent: a.id })}
                  className="komi-btn-secondary h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  style={
                    active
                      ? { borderColor: "var(--primary)", color: "var(--primary)" }
                      : undefined
                  }
                >
                  <span
                    className="w-3.5 h-3.5 shrink-0"
                    style={{
                      backgroundColor: a.swatch,
                      borderRadius: theme.personality === "manga" ? "0px" : "9999px",
                      border: "1px solid rgba(0,0,0,0.25)",
                    }}
                  />
                  <span>{a.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Motion */}
        <div className="space-y-2.5 pt-4 border-t komi-divider">
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            Motion Level
          </div>
          <div className="flex flex-wrap gap-2">
            {MOTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => updateTheme({ motion: m.id })}
                className={`${
                  theme.motion === m.id ? "komi-btn-primary" : "komi-btn-secondary"
                } h-9 px-4 text-xs font-semibold cursor-pointer`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reset */}
        <div className="pt-4 border-t komi-divider flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs" style={{ color: "var(--fg-muted)" }}>
            Reset saved apps, history, custom Forgejo hosts, and appearance preferences.
          </div>
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setConfirmReset(false);
                }}
                className="komi-btn-primary h-9 px-3.5 text-xs font-semibold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="komi-btn-secondary h-9 px-3.5 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="komi-btn-secondary h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Local Data</span>
            </button>
          )}
        </div>
      </section>

      {/* What's New Changelog */}
      {whatsNew.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-2xl">What&apos;s New History</h2>
          <div className="space-y-3">
            {whatsNew.slice(0, 4).map((entry) => (
              <div key={entry.versionCode} className="komi-panel-flat p-5 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="font-display text-lg">v{entry.versionName}</div>
                  <div className="text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
                    {entry.releaseDate}
                  </div>
                </div>
                {entry.sections.map((sec, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--primary)" }}>
                      {sec.type}
                    </div>
                    <ul className="list-disc pl-5 text-sm space-y-1" style={{ color: "var(--fg-muted)" }}>
                      {sec.bullets.map((b, bi) => (
                        <li key={bi}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Open-Source Licenses */}
      {licenses.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-2xl">Upstream Open-Source Credits</h2>
          <div className="komi-panel-flat divide-y komi-divider">
            {licenses.slice(0, 18).map((lib) => (
              <div
                key={lib.name}
                className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm"
              >
                <a
                  href={lib.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold hover:underline truncate"
                >
                  {lib.name}
                </a>
                <span className="text-xs font-mono-code shrink-0" style={{ color: "var(--fg-muted)" }}>
                  {lib.license}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
