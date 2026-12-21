"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  Check,
  Compass,
  Cpu,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  Moon,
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
  { href: "/", label: "Explore", jp: "発見", icon: Compass },
  { href: "/charts", label: "Top Charts", jp: "ランキング", icon: TrendingUp },
  { href: "/you", label: "Library", jp: "書庫", icon: Bookmark },
  { href: "/merge", label: "Merge", jp: "統合", icon: Layers },
  { href: "/tweaks", label: "Profile", jp: "設定", icon: User },
  { href: "/search", label: "Search", jp: "検索", icon: Search },
  { href: "/runtime", label: "Runtimes", jp: "実行環境", icon: Cpu },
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

  const isManga = theme.personality === "manga";
  const isBrowsePage =
    pathname === "/" || pathname === "/charts" || pathname === "/search";
  const isExplorePage = pathname === "/";

  const isDark =
    isManga
      ? theme.mangaPaper === "night" || theme.mangaPaper === "nord"
      : theme.classicMode === "dark" || theme.classicMode === "amoled";

  const handleToggleDark = () => {
    if (isManga) {
      updateTheme({ mangaPaper: isDark ? "day" : "night" });
    } else {
      updateTheme({ classicMode: isDark ? "light" : "dark" });
    }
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
          borderBottom: "var(--border-panel) solid var(--outline)",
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
              src="/app_icon.png"
              alt="SuperHyperStore"
              className="w-7 h-7 object-cover shrink-0"
              style={{
                borderRadius: isManga ? "0px" : "8px",
                border: isManga ? "2px solid var(--outline)" : "none",
              }}
            />
            <span className="font-display text-xl leading-none tracking-tight">
              SuperHyperStore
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
              className="komi-input w-full h-9 pl-9 pr-3 text-sm"
            />
          </div>
        </form>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleDark}
            className="inline-flex items-center justify-center w-9 h-9 cursor-pointer transition-colors hover:opacity-80 shrink-0"
            style={{
              backgroundColor: "var(--surface-well)",
              border: "var(--border-chip) solid var(--outline)",
              borderRadius: "var(--radius-control)",
              color: "var(--fg)",
            }}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <Link
            href="/you"
            className="komi-btn-primary h-9 px-3 inline-flex items-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Library{savedCount > 0 ? ` (${savedCount})` : ""}</span>
          </Link>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar matching DesktopSidebar.kt */}
        <aside
          className={`hidden md:flex flex-col shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto transition-[width] duration-150 ${
            sidebarCollapsed ? "w-[72px] px-2" : "w-[228px] px-3"
          } py-4 gap-1`}
          style={{
            backgroundColor: "var(--surface)",
            borderRight: "var(--border-panel) solid var(--outline)",
          }}
        >
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-2 px-1.5 pb-1.5">
              <span
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--fg-muted)" }}
              >
                Browse
              </span>
              {isManga && (
                <span className="text-[11px]" style={{ color: "var(--fg-muted)" }}>
                  航行
                </span>
              )}
            </div>
          ) : (
            <div className="flex justify-center py-1">
              <span
                className="w-7 h-0.5 block"
                style={{ backgroundColor: "var(--outline)" }}
              />
            </div>
          )}

          <nav className="flex flex-col gap-1">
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
                  } text-sm font-semibold transition-all whitespace-nowrap`}
                  style={{
                    backgroundColor: selected ? "var(--primary)" : "transparent",
                    color: selected ? "var(--on-primary)" : "var(--fg)",
                    borderRadius: "var(--radius-control)",
                    border:
                      selected && isManga
                        ? "2.5px solid var(--outline)"
                        : "2px solid transparent",
                    boxShadow:
                      selected && isManga
                        ? "3px 3px 0px var(--shadow-color)"
                        : "none",
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {isManga && (
                        <span
                          className="text-[11px] font-normal opacity-80"
                        >
                          {item.jp}
                        </span>
                      )}
                    </>
                  )}
                </Link>
              );
            })}
          </nav>

          {isBrowsePage && (
            <div className="mt-4 pt-3 border-t komi-divider flex flex-col gap-0.5">
              {!sidebarCollapsed && (
                <div className="flex items-center gap-2 px-1.5 pb-1.5">
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: "var(--fg-muted)" }}
                  >
                    Platform
                  </span>
                  {isManga && (
                    <span className="text-[11px]" style={{ color: "var(--fg-muted)" }}>
                      対応
                    </span>
                  )}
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
                        : "h-8 px-2 gap-2.5 text-left"
                    } text-sm font-medium whitespace-nowrap`}
                    style={{
                      backgroundColor: selected && sidebarCollapsed ? "var(--primary-soft)" : "transparent",
                      color: "var(--fg)",
                      borderRadius: "var(--radius-control)",
                    }}
                  >
                    {!sidebarCollapsed && (
                      <span
                        className="w-3.5 h-3.5 inline-flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: selected ? "var(--primary)" : "transparent",
                          border: `${isManga ? "2px" : "1.5px"} solid ${
                            isManga ? "var(--outline)" : selected ? "var(--primary)" : "var(--outline-soft)"
                          }`,
                          borderRadius: isManga ? "0px" : "4px",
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
            <div className="mt-4 pt-3 border-t komi-divider flex flex-col gap-0.5">
              {!sidebarCollapsed && (
                <div className="flex items-center gap-2 px-1.5 pb-1.5">
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: "var(--fg-muted)" }}
                  >
                    Categories
                  </span>
                  {isManga && (
                    <span className="text-[11px]" style={{ color: "var(--fg-muted)" }}>
                      部門
                    </span>
                  )}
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
                        : "h-7.5 px-2 gap-2.5 text-left"
                    } text-sm font-medium whitespace-nowrap`}
                    style={{
                      color: selected ? "var(--fg)" : "var(--fg-muted)",
                      borderRadius: "var(--radius-control)",
                    }}
                  >
                    <span
                      className={`w-2 h-2 shrink-0 ${isManga ? "rotate-45" : "rounded-full"}`}
                      style={{
                        backgroundColor: selected ? "var(--primary)" : "transparent",
                        border: `1.5px solid ${selected ? "var(--primary)" : "var(--outline-soft)"}`,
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
            <div className="mt-auto pt-4 border-t komi-divider text-[11px] px-1.5 leading-relaxed" style={{ color: "var(--fg-muted)" }}>
              <div>SuperHyperStore</div>
              <div>Apache-2.0 · Fork of Komi Store</div>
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
          borderTop: "var(--border-panel) solid var(--outline)",
        }}
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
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
