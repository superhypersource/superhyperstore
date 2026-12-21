"use client";

import React, { useEffect, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { useStore } from "@/lib/store-context";
import type {
  AccentId,
  LicenseEntry,
  MotionLevel,
  ThemeMode,
  WhatsNewEntry,
} from "@/lib/types";

const ACCENTS: Array<{ id: AccentId; label: string; swatch: string }> = [
  { id: "cobalt", label: "Cobalt", swatch: "#1D4ED8" },
  { id: "cyan", label: "Cyan", swatch: "#0284C7" },
  { id: "indigo", label: "Indigo", swatch: "#4F46E5" },
  { id: "emerald", label: "Emerald", swatch: "#059669" },
  { id: "amber", label: "Amber", swatch: "#D97706" },
  { id: "mono", label: "Mono", swatch: "#475569" },
];

const MODES: Array<{ id: ThemeMode; label: string }> = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "oled", label: "OLED Black" },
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
          Brand &amp; Appearance
        </h1>
        <p className="text-sm" style={{ color: "var(--fg-muted)" }}>
          Original SuperHyperStore identity, Hypercube brand marks, and surface preferences.
        </p>
      </div>

      {/* SuperHyperStore Original Logo Kit */}
      <section className="shs-panel p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl">SuperHyperStore Logo Assets</h2>
          <p className="text-xs" style={{ color: "var(--fg-muted)" }}>
            Isometric folded hypercube forming the H monogram in electric cobalt, cyan, and obsidian navy.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="shs-panel-flat p-4 flex items-center gap-4">
            <img
              src="/hyperstore-logo.jpg"
              alt="SuperHyperStore light logo"
              className="w-20 h-20 object-cover rounded-xl shrink-0"
              style={{ border: "1px solid var(--outline)", backgroundColor: "#ffffff" }}
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <div className="font-semibold text-sm">Light Mark</div>
                <div className="text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
                  hyperstore-logo.jpg
                </div>
              </div>
              <a
                href="/hyperstore-logo.jpg"
                download="superhyperstore-logo-light.jpg"
                className="shs-btn-secondary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            </div>
          </div>

          <div className="shs-panel-flat p-4 flex items-center gap-4">
            <img
              src="/hyperstore-logo-dark.jpg"
              alt="SuperHyperStore dark logo"
              className="w-20 h-20 object-cover rounded-xl shrink-0"
              style={{ border: "1px solid var(--outline)", backgroundColor: "#0a0e17" }}
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <div className="font-semibold text-sm">Dark Mark</div>
                <div className="text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
                  hyperstore-logo-dark.jpg
                </div>
              </div>
              <a
                href="/hyperstore-logo-dark.jpg"
                download="superhyperstore-logo-dark.jpg"
                className="shs-btn-secondary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Theme System */}
      <section className="shs-panel p-6 space-y-6">
        <div className="space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            Design System
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => updateTheme({ personality: "hyper" })}
              className={`${
                theme.personality === "hyper" ? "shs-btn-primary" : "shs-btn-secondary"
              } p-4 text-left cursor-pointer`}
            >
              <div className="font-display text-lg">Hyper Studio</div>
              <div className="text-xs opacity-85 mt-0.5">
                Cool architectural slate, crisp hairline surfaces, soft cobalt elevation, Nunito + Noto Sans.
              </div>
            </button>
            <button
              type="button"
              onClick={() => updateTheme({ personality: "blueprint" })}
              className={`${
                theme.personality === "blueprint" ? "shs-btn-primary" : "shs-btn-secondary"
              } p-4 text-left cursor-pointer`}
            >
              <div className="font-display text-lg">Blueprint Sharp</div>
              <div className="text-xs opacity-85 mt-0.5">
                Precision 4px drafting geometry, cobalt blueprint grid, JetBrains Mono headings.
              </div>
            </button>
          </div>
        </div>

        {/* Surface Mode */}
        <div className="space-y-2.5 pt-4 border-t shs-divider">
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            Surface Mode
          </div>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => updateTheme({ mode: m.id })}
                className={`${
                  theme.mode === m.id ? "shs-btn-primary" : "shs-btn-secondary"
                } h-9 px-4 text-xs font-semibold cursor-pointer`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Accent */}
        <div className="space-y-2.5 pt-4 border-t shs-divider">
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            Accent Color
          </div>
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((a) => {
              const active = theme.accent === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => updateTheme({ accent: a.id })}
                  className="shs-btn-secondary h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  style={
                    active
                      ? { borderColor: "var(--primary)", color: "var(--primary)" }
                      : undefined
                  }
                >
                  <span
                    className="w-3.5 h-3.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: a.swatch,
                      border: "1px solid rgba(0,0,0,0.2)",
                    }}
                  />
                  <span>{a.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Motion */}
        <div className="space-y-2.5 pt-4 border-t shs-divider">
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            Motion Level
          </div>
          <div className="flex flex-wrap gap-2">
            {MOTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => updateTheme({ motion: m.id })}
                className={`${
                  theme.motion === m.id ? "shs-btn-primary" : "shs-btn-secondary"
                } h-9 px-4 text-xs font-semibold cursor-pointer`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reset */}
        <div className="pt-4 border-t shs-divider flex flex-wrap items-center justify-between gap-3">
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
                className="shs-btn-primary h-9 px-3.5 text-xs font-semibold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="shs-btn-secondary h-9 px-3.5 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="shs-btn-secondary h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
          <h2 className="font-display text-2xl">Release Changelog</h2>
          <div className="space-y-3">
            {whatsNew.slice(0, 4).map((entry) => (
              <div key={entry.versionCode} className="shs-panel-flat p-5 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="font-display text-lg">v{entry.versionName}</div>
                  <div className="text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
                    {entry.releaseDate}
                  </div>
                </div>
                {entry.sections.map((sec, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--primary)" }}>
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
          <h2 className="font-display text-2xl">Open-Source Credits</h2>
          <div className="shs-panel-flat divide-y shs-divider">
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
