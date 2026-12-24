"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Flame,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
  X,
  Compass,
} from "lucide-react";
import { useStore } from "@/lib/store-context";
import {
  FEED_CATEGORIES,
  type DiscoveryPlatform,
  type FeedCategory,
} from "@/lib/types";
import { countActiveStoreFilters } from "@/lib/nav-config";
import { PlatformIcon, platformLabel } from "./PlatformIcon";

const PLATFORMS: DiscoveryPlatform[] = [
  "All",
  "Android",
  "Windows",
  "Macos",
  "Linux",
];

const RAM_OPTIONS = [
  { label: "All RAM", value: 0 },
  { label: "≤ 1 GB", value: 1024 },
  { label: "≤ 2 GB", value: 2048 },
  { label: "≤ 4 GB", value: 4096 },
  { label: "≤ 8 GB", value: 8192 },
];

const CATEGORY_LABELS: Record<FeedCategory, string> = {
  All: "All",
  Ai: "AI",
  Privacy: "Privacy",
  Networking: "Networking",
  Media: "Media",
  Social: "Social",
  Reading: "Reading",
  Tools: "Tools",
};

export function FilterSheetModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    platform,
    setPlatform,
    category,
    setCategory,
    maxRamMb,
    setMaxRamMb,
    theme,
  } = useStore();

  const activeCount = countActiveStoreFilters({ platform, category, maxRamMb });
  const reduceMotion = theme.motion === "none";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleReset = () => {
    setPlatform("All");
    setCategory("All");
    setMaxRamMb(0);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Filter apps and catalog"
        >
          <motion.button
            type="button"
            aria-label="Close filters backdrop"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.16 }}
            className="absolute inset-0 cursor-pointer"
            style={{
              backgroundColor: "rgba(5, 10, 22, 0.62)",
            }}
          />

          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="shs-panel relative z-10 w-full max-w-lg max-h-[85vh] overflow-y-auto p-5 sm:p-6 space-y-5"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--primary-soft)",
                    color: "var(--primary)",
                    borderRadius: "var(--radius-control)",
                  }}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display text-xl leading-tight">
                    Store Filters
                  </h2>
                  <p className="text-xs" style={{ color: "var(--fg-muted)" }}>
                    {activeCount === 0
                      ? "Showing all platforms, categories & RAM tiers"
                      : `${activeCount} active filter${activeCount > 1 ? "s" : ""} applied`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close filters"
                className="shs-btn-secondary shs-tap w-9 h-9 inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Platform */}
            <div className="space-y-2.5">
              <div
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--fg-muted)" }}
              >
                Platform
              </div>
              <div className="flex flex-wrap gap-2">
                {PLATFORMS.map((p) => {
                  const active = p === platform;
                  return (
                    <motion.button
                      key={p}
                      type="button"
                      whileTap={reduceMotion ? undefined : { scale: 0.93 }}
                      onClick={() => setPlatform(p)}
                      aria-pressed={active}
                      className="h-9 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shs-tap"
                      style={{
                        backgroundColor: active ? "var(--primary)" : "var(--surface-well)",
                        color: active ? "var(--on-primary)" : "var(--fg)",
                        border: `1px solid ${active ? "var(--primary)" : "var(--outline)"}`,
                        borderRadius: "var(--radius-control)",
                      }}
                    >
                      <PlatformIcon platform={p} className="w-3.5 h-3.5" />
                      <span>{platformLabel(p)}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Category */}
            <div className="space-y-2.5 pt-3 border-t shs-divider">
              <div
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--fg-muted)" }}
              >
                Category
              </div>
              <div className="flex flex-wrap gap-2">
                {FEED_CATEGORIES.map((c) => {
                  const active = c === category;
                  return (
                    <motion.button
                      key={c}
                      type="button"
                      whileTap={reduceMotion ? undefined : { scale: 0.93 }}
                      onClick={() => setCategory(c)}
                      aria-pressed={active}
                      className="h-8.5 px-3 text-xs font-semibold cursor-pointer shs-tap"
                      style={{
                        backgroundColor: active ? "var(--primary)" : "var(--surface-well)",
                        color: active ? "var(--on-primary)" : "var(--fg)",
                        border: `1px solid ${active ? "var(--primary)" : "var(--outline)"}`,
                        borderRadius: "var(--radius-control)",
                      }}
                    >
                      {CATEGORY_LABELS[c]}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* RAM Tier */}
            <div className="space-y-2.5 pt-3 border-t shs-divider">
              <div
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--fg-muted)" }}
              >
                Registry RAM Limit
              </div>
              <div className="flex flex-wrap gap-2">
                {RAM_OPTIONS.map((opt) => {
                  const active = opt.value === maxRamMb;
                  return (
                    <motion.button
                      key={opt.value}
                      type="button"
                      whileTap={reduceMotion ? undefined : { scale: 0.93 }}
                      onClick={() => setMaxRamMb(opt.value)}
                      aria-pressed={active}
                      className="h-8.5 px-3 text-xs font-mono-code font-semibold cursor-pointer shs-tap"
                      style={{
                        backgroundColor: active ? "var(--primary)" : "var(--surface-well)",
                        color: active ? "var(--on-primary)" : "var(--fg)",
                        border: `1px solid ${active ? "var(--primary)" : "var(--outline)"}`,
                        borderRadius: "var(--radius-control)",
                      }}
                    >
                      {opt.label}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Quick Feeds */}
            <div className="space-y-2.5 pt-3 border-t shs-divider">
              <div
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--fg-muted)" }}
              >
                Jump to Feed
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Link
                  href="/"
                  onClick={onClose}
                  className="shs-btn-secondary shs-tap h-9 px-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Explore</span>
                </Link>
                <Link
                  href="/trending"
                  onClick={onClose}
                  className="shs-btn-secondary shs-tap h-9 px-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Trending</span>
                </Link>
                <Link
                  href="/charts"
                  onClick={onClose}
                  className="shs-btn-secondary shs-tap h-9 px-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Charts</span>
                </Link>
              </div>
            </div>

            {/* Footer actions */}
            <div className="flex items-center justify-between gap-3 pt-3 border-t shs-divider">
              <button
                type="button"
                onClick={handleReset}
                disabled={activeCount === 0}
                className="shs-btn-secondary shs-tap h-9 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>

              <motion.button
                type="button"
                whileTap={reduceMotion ? undefined : { scale: 0.95 }}
                onClick={onClose}
                className="shs-btn-primary h-9 px-5 text-xs font-semibold cursor-pointer"
              >
                Apply &amp; Close
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
