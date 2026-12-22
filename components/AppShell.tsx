"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  Check,
  Compass,
  Cpu,
  Flame,
  Layers,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Rocket,
  Search,
  ShieldCheck,
  Sun,
  TrendingUp,
  User,
} from "lucide-react";
import { useStore } from "@/lib/store-context";
import {
  FEED_CATEGORIES,
  type DiscoveryPlatform,
  type FeedCategory,
} from "@/lib/types";
import { PlatformIcon, platformLabel } from "./PlatformIcon";

const SIDEBAR_PLATFORMS: DiscoveryPlatform[] = [
  "All",
  "Android",
  "Windows",
  "Macos",
  "Linux",
];

const NAV_ITEMS = [
  { href: "/", label: "Explore", icon: Compass },
  { href: "/trending", label: "GitHub Trending", icon: Flame },
  { href: "/charts", label: "Top Charts", icon: TrendingUp },
  { href: "/you", label: "Library", icon: Bookmark },
  { href: "/deploy", label: "Deploy", icon: Rocket },
  { href: "/merge", label: "Merge", icon: Layers },
  { href: "/org", label: "Org Hub", icon: Network },
  { href: "/alm", label: "ALM Control", icon: ShieldCheck },
  { href: "/search", label: "Search", icon: Search },
  { href: "/runtime", label: "Runtimes", icon: Cpu },
  { href: "/tweaks", label: "Settings", icon: User },
];

const MOBILE_NAV_ITEMS = [
  { href: "/", label: "Explore", icon: Compass },
  { href: "/trending", label: "Trending", icon: Flame },
  { href: "/charts", label: "Charts", icon: TrendingUp },
  { href: "/deploy", label: "Deploy", icon: Rocket },
  { href: "/merge", label: "Merge", icon: Layers },
  { href: "/you", label: "Library", icon: Bookmark },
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

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    theme,
    updateTheme,
    platform,
    setPlatform,
    category,
    setCategory,
    sidebarCollapsed,
    setSidebarCollapsed,
    favourites,
    trackedApps,
  } = useStore();
  const [quickQuery, setQuickQuery] = useState("");

  const isBrowsePage =
    pathname === "/" || pathname === "/charts" || pathname === "/search";
  const isExplorePage = pathname === "/";

  const isDark = theme.mode === "dark" || theme.mode === "oled";
  const isBlueprint = theme.personality === "blueprint";

  const handleToggleDark = () => {
    updateTheme({ mode: isDark ? "light" : "dark" });
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/search");
    }
  };

  const savedCount = favourites.length + trackedApps.length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top header bar */}
      <header
        className="sticky top-0 z-30 h-14 px-4 md:px-5 flex items-center justify-between gap-4"
        style={{
          backgroundColor: "var(--surface)",
          borderBottom: "1px solid var(--outline)",
        }}
      >
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden md:inline-flex items-center justify-center w-9 h-9 cursor-pointer transition-colors hover:opacity-80 shrink-0"
            style={{
              color: "var(--fg)",
              borderRadius: "var(--radius-control)",
            }}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          <Link
            href="/"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <img
              src={isDark ? "/hyperstore-logo-dark.jpg" : "/hyperstore-logo.jpg"}
              alt="SuperHyperStore"
              className="w-8 h-8 object-cover shrink-0"
              style={{
                borderRadius: isBlueprint ? "4px" : "8px",
                border: "1px solid var(--outline)",
              }}
            />
            <span className="font-display text-lg leading-none tracking-tight">
              <span>Super</span>
              <span style={{ color: "var(--primary)" }}>Hyper</span>
              <span>Store</span>
            </span>
          </Link>
        </div>

        <form
          onSubmit={handleQuickSearch}
          className="hidden sm:flex items-center flex-1 max-w-md mx-2"
        >
          <div className="relative w-full">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: "var(--fg-muted)" }}
            />
            <input
              type="search"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Search apps, owners, or paste repo URL..."
              className="shs-input w-full h-9 pl-9 pr-3 text-sm"
            />
          </div>
        </form>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleDark}
            className="shs-btn-secondary inline-flex items-center justify-center w-9 h-9 cursor-pointer shrink-0"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <Link
            href="/you"
            className="shs-btn-primary h-9 px-3.5 inline-flex items-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Library{savedCount > 0 ? ` (${savedCount})` : ""}</span>
          </Link>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden md:flex flex-col shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto transition-[width] duration-150 ${
            sidebarCollapsed ? "w-[72px] px-2" : "w-[224px] px-3"
          } py-4 gap-1`}
          style={{
            backgroundColor: "var(--surface)",
            borderRight: "1px solid var(--outline)",
          }}
        >
          {!sidebarCollapsed && (
            <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
              Navigation
            </div>
          )}

          <nav className="flex flex-col gap-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const selected =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`flex items-center ${
                    sidebarCollapsed ? "justify-center h-10" : "h-9 px-2.5 gap-2.5"
                  } text-sm font-medium transition-colors whitespace-nowrap`}
                  style={{
                    backgroundColor: selected ? "var(--primary-soft)" : "transparent",
                    color: selected ? "var(--primary)" : "var(--fg-muted)",
                    borderRadius: "var(--radius-control)",
                    fontWeight: selected ? 700 : 500,
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && (
                    <span className="flex-1 truncate">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          {isBrowsePage && (
            <div className="mt-5 pt-4 border-t shs-divider flex flex-col gap-0.5">
              {!sidebarCollapsed && (
                <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                  Platform
                </div>
              )}

              {SIDEBAR_PLATFORMS.map((p) => {
                const selected = p === platform;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(p)}
                    title={sidebarCollapsed ? platformLabel(p) : undefined}
                    className={`flex items-center cursor-pointer transition-colors ${
                      sidebarCollapsed
                        ? "justify-center h-9"
                        : "h-8 px-2.5 gap-2.5 text-left"
                    } text-sm whitespace-nowrap`}
                    style={{
                      backgroundColor: selected && sidebarCollapsed ? "var(--primary-soft)" : "transparent",
                      color: selected ? "var(--fg)" : "var(--fg-muted)",
                      fontWeight: selected ? 600 : 400,
                      borderRadius: "var(--radius-control)",
                    }}
                  >
                    {!sidebarCollapsed && (
                      <span
                        className="w-3.5 h-3.5 inline-flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: selected ? "var(--primary)" : "transparent",
                          border: `1.5px solid ${selected ? "var(--primary)" : "var(--outline)"}`,
                          borderRadius: isBlueprint ? "2px" : "4px",
                          color: "var(--on-primary)",
                        }}
                      >
                        {selected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                    )}
                    <PlatformIcon platform={p} className="w-3.5 h-3.5 shrink-0" />
                    {!sidebarCollapsed && (
                      <span className="truncate">{platformLabel(p)}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {isExplorePage && (
            <div className="mt-5 pt-4 border-t shs-divider flex flex-col gap-0.5">
              {!sidebarCollapsed && (
                <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                  Categories
                </div>
              )}

              {FEED_CATEGORIES.map((c) => {
                const selected = c === category;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    title={sidebarCollapsed ? CATEGORY_LABELS[c] : undefined}
                    className={`flex items-center cursor-pointer transition-colors ${
                      sidebarCollapsed
                        ? "justify-center h-8"
                        : "h-7.5 px-2.5 gap-2.5 text-left"
                    } text-sm whitespace-nowrap`}
                    style={{
                      color: selected ? "var(--primary)" : "var(--fg-muted)",
                      fontWeight: selected ? 600 : 400,
                      borderRadius: "var(--radius-control)",
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: selected ? "var(--primary)" : "var(--outline)",
                      }}
                    />
                    {!sidebarCollapsed && (
                      <span className="truncate">{CATEGORY_LABELS[c]}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {!sidebarCollapsed && (
            <div
              className="mt-auto pt-4 border-t shs-divider text-[11px] px-2 leading-relaxed"
              style={{ color: "var(--fg-muted)" }}
            >
              <div className="font-semibold" style={{ color: "var(--fg)" }}>
                SuperHyperStore
              </div>
              <div>superhypersource · Apache-2.0</div>
            </div>
          )}
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 pb-20 md:pb-12">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 flex items-center justify-around px-1"
        style={{
          backgroundColor: "var(--surface)",
          borderTop: "1px solid var(--outline)",
        }}
      >
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const selected =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap"
              style={{
                color: selected ? "var(--primary)" : "var(--fg-muted)",
              }}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
