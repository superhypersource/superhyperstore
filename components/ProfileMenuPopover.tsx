"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Bookmark,
  ExternalLink,
  Github,
  Layers,
  LogOut,
  Moon,
  Network,
  Rocket,
  Settings,
  ShieldCheck,
  Sun,
  User,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store-context";

export interface ProfileSessionUser {
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
}

export function ProfileSheetModal({
  open,
  onClose,
  user,
  onSignedOut,
}: {
  open: boolean;
  onClose: () => void;
  user: ProfileSessionUser | null;
  onSignedOut: () => void;
}) {
  const { theme, updateTheme, favourites, trackedApps } = useStore();
  const [signingOut, setSigningOut] = useState(false);

  const isDark = theme.mode === "dark" || theme.mode === "oled";
  const reduceMotion = theme.motion === "none";
  const savedCount = favourites.length + trackedApps.length;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      onSignedOut();
      onClose();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-start justify-center sm:justify-end p-3 sm:p-5 sm:pt-16"
          role="dialog"
          aria-modal="true"
          aria-label="Profile and account menu"
        >
          <motion.button
            type="button"
            aria-label="Close profile menu backdrop"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.14 }}
            className="absolute inset-0 cursor-pointer"
            style={{
              backgroundColor: "rgba(5, 10, 22, 0.52)",
            }}
          />

          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="shs-panel relative z-10 w-full max-w-sm p-5 space-y-4"
          >
            {/* Account Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.login}
                    className="w-12 h-12 object-cover shrink-0"
                    style={{
                      borderRadius: "var(--radius-control)",
                      border: "1px solid var(--outline)",
                    }}
                  />
                ) : (
                  <div
                    className="w-12 h-12 flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: "var(--primary-soft)",
                      color: "var(--primary)",
                      borderRadius: "var(--radius-control)",
                      border: "1px solid var(--outline)",
                    }}
                  >
                    <User className="w-5 h-5" />
                  </div>
                )}

                <div className="min-w-0">
                  <div className="font-display text-lg leading-tight truncate">
                    {user ? user.name || user.login : "Guest Profile"}
                  </div>
                  {user ? (
                    <a
                      href={user.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-mono-code inline-flex items-center gap-1 hover:underline"
                      style={{ color: "var(--primary)" }}
                    >
                      <span>@{user.login}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <div className="text-xs" style={{ color: "var(--fg-muted)" }}>
                      Local browser library · {savedCount} saved
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close profile menu"
                className="shs-btn-secondary shs-tap w-8 h-8 inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Auth CTA */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/deploy"
                  onClick={onClose}
                  className="shs-btn-primary shs-tap flex-1 h-9 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Deploy APK</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={signingOut}
                  className="shs-btn-secondary shs-tap h-9 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{signingOut ? "..." : "Sign out"}</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={onClose}
                className="shs-btn-primary shs-tap w-full h-10 px-4 text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                <Github className="w-4 h-4" />
                <span>Sign in with GitHub</span>
              </Link>
            )}

            {/* Quick Workspace Links */}
            <div className="pt-3 border-t shs-divider grid grid-cols-2 gap-2">
              {[
                { href: "/you", label: `Library (${savedCount})`, icon: Bookmark },
                { href: "/org", label: "Org Hub", icon: Network },
                { href: "/alm", label: "ALM Control", icon: ShieldCheck },
                { href: "/merge", label: "Merge Studio", icon: Layers },
                { href: "/deploy", label: "Deploy APK", icon: Rocket },
                { href: "/tweaks", label: "Settings", icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className="shs-btn-secondary shs-tap h-9 px-2.5 text-xs font-semibold inline-flex items-center gap-1.5 truncate"
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* Quick Appearance Toggle */}
            <div className="pt-3 border-t shs-divider flex items-center justify-between gap-2">
              <span
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--fg-muted)" }}
              >
                Surface
              </span>
              <div className="flex items-center gap-1.5">
                {(["light", "dark", "oled"] as const).map((m) => {
                  const active = theme.mode === m;
                  return (
                    <motion.button
                      key={m}
                      type="button"
                      whileTap={reduceMotion ? undefined : { scale: 0.92 }}
                      onClick={() => updateTheme({ mode: m })}
                      className="h-7 px-2.5 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 capitalize shs-tap"
                      style={{
                        backgroundColor: active ? "var(--primary)" : "var(--surface-well)",
                        color: active ? "var(--on-primary)" : "var(--fg-muted)",
                        border: `1px solid ${active ? "var(--primary)" : "var(--outline)"}`,
                        borderRadius: "var(--radius-control)",
                      }}
                    >
                      {m === "light" ? (
                        <Sun className="w-3 h-3" />
                      ) : (
                        <Moon className="w-3 h-3" />
                      )}
                      <span>{m === "oled" ? "OLED" : m}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="text-[11px] font-mono-code" style={{ color: "var(--fg-muted)" }}>
              {isDark ? "Prism glow active" : "Switch to Dark for full prism glow"}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
