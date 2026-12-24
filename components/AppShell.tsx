"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Bookmark,
  Check,
  Compass,
  Cpu,
  Flame,
  Github,
  Layers,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Rocket,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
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
import {
  NAV_GROUP_LABELS,
  countActiveStoreFilters,
  getMobileRoutes,
  getSidebarRoutes,
  resolveCommandDestination,
  type AppRouteItem,
  type NavGroupId,
} from "@/lib/nav-config";
import { PlatformIcon, platformLabel } from "./PlatformIcon";
import { FilterSheetModal } from "./FilterSheetModal";
import {
  ProfileSheetModal,
  type ProfileSessionUser,
} from "./ProfileMenuPopover";
import { PrismCommandBar } from "./PrismCommandBar";

const SIDEBAR_PLATFORMS: DiscoveryPlatform[] = [
  "All",
  "Android",
  "Windows",
  "Macos",
  "Linux",
];

const NAV_GROUPS: NavGroupId[] = ["discover", "ecosystem", "system"];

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

function RouteIcon({
  iconKey,
  className,
}: {
  iconKey: AppRouteItem["iconKey"];
  className?: string;
}) {
  switch (iconKey) {
    case "compass":
      return <Compass className={className} />;
    case "flame":
      return <Flame className={className} />;
    case "trending":
      return <TrendingUp className={className} />;
    case "search":
      return <Search className={className} />;
    case "network":
      return <Network className={className} />;
    case "shield":
      return <ShieldCheck className={className} />;
    case "rocket":
      return <Rocket className={className} />;
    case "layers":
      return <Layers className={className} />;
    case "bookmark":
      return <Bookmark className={className} />;
    case "cpu":
      return <Cpu className={className} />;
    case "settings":
      return <Settings className={className} />;
    case "login":
      return <Github className={className} />;
  }
}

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
    maxRamMb,
    forgejoHosts,
    sidebarCollapsed,
    setSidebarCollapsed,
    favourites,
    trackedApps,
  } = useStore();

  const [quickQuery, setQuickQuery] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sessionUser, setSessionUser] = useState<ProfileSessionUser | null>(
    null,
  );

  // Hydrate real GitHub session state for the Profile button & menu
  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.authenticated && data.user?.login) {
          setSessionUser({
            login: data.user.login,
            name: data.user.name ?? null,
            avatarUrl: data.user.avatarUrl ?? "",
            htmlUrl:
              data.user.htmlUrl ?? `https://github.com/${data.user.login}`,
          });
        } else {
          setSessionUser(null);
        }
      })
      .catch(() => {
        if (active) setSessionUser(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const sidebarRoutes = getSidebarRoutes();
  const mobileRoutes = getMobileRoutes();

  const isBrowsePage =
    pathname === "/" || pathname === "/charts" || pathname === "/search";
  const isExplorePage = pathname === "/";

  const isDark = theme.mode === "dark" || theme.mode === "oled";
  const isBlueprint = theme.personality === "blueprint";
  const reduceMotion = theme.motion === "none";

  const activeFilterCount = countActiveStoreFilters({
    platform,
    category,
    maxRamMb,
  });

  const handleToggleDark = () => {
    updateTheme({ mode: isDark ? "light" : "dark" });
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const dest = resolveCommandDestination(quickQuery, forgejoHosts);
    router.push(dest);
  };

  const savedCount = favourites.length + trackedApps.length;

  return (
    <div className="min-h-screen flex flex-col shs-prism-edges">
      {/* Top header bar */}
      <header
        className="sticky top-0 z-30 h-14 px-3.5 sm:px-5 flex items-center justify-between gap-2.5 sm:gap-4"
        style={{
          backgroundColor: "var(--surface)",
          borderBottom: "1px solid var(--outline)",
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <motion.button
            type="button"
            whileTap={reduceMotion ? undefined : { scale: 0.9 }}
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden md:inline-flex items-center justify-center w-9 h-9 cursor-pointer transition-colors hover:opacity-80 shrink-0 shs-tap"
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
          </motion.button>

          <Link
            href="/"
            className="flex items-center gap-2 whitespace-nowrap shrink-0 shs-tap"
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
            <span className="font-display text-base sm:text-lg leading-none tracking-tight">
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
              placeholder="Search apps, owner/repo, or type alm..."
              className="shs-input w-full h-9 pl-9 pr-3 text-sm"
            />
          </div>
        </form>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Header Filter Trigger */}
          <motion.button
            type="button"
            whileTap={reduceMotion ? undefined : { scale: 0.9 }}
            onClick={() => setFilterOpen(true)}
            className="shs-btn-secondary shs-tap relative inline-flex items-center justify-center h-9 px-2.5 lg:px-3 gap-1.5 cursor-pointer shrink-0"
            aria-label={
              activeFilterCount > 0
                ? `Open filters (${activeFilterCount} active)`
                : "Open filters"
            }
            title="Filters"
            style={
              activeFilterCount > 0
                ? {
                    borderColor: "var(--primary)",
                    backgroundColor: "var(--primary-soft)",
                    color: "var(--primary)",
                  }
                : undefined
            }
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span className="hidden lg:inline text-xs font-semibold">
              Filter
            </span>
            {activeFilterCount > 0 && (
              <span
                className="text-[10px] font-mono-code font-bold leading-none min-w-[16px] h-4 px-1 inline-flex items-center justify-center rounded-full"
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--on-primary)",
                }}
              >
                {activeFilterCount}
              </span>
            )}
          </motion.button>

          {/* Theme Mode Toggle */}
          <motion.button
            type="button"
            whileTap={reduceMotion ? undefined : { scale: 0.9 }}
            onClick={handleToggleDark}
            className="shs-btn-secondary shs-tap inline-flex items-center justify-center w-9 h-9 cursor-pointer shrink-0"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </motion.button>

          {/* Header Library Shortcut (desktop/tablet) */}
          <Link
            href="/you"
            className="shs-btn-primary shs-tap hidden sm:inline-flex h-9 px-3 items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Library{savedCount > 0 ? ` (${savedCount})` : ""}</span>
          </Link>

          {/* Header Profile Trigger */}
          <motion.button
            type="button"
            whileTap={reduceMotion ? undefined : { scale: 0.9 }}
            onClick={() => setProfileOpen(true)}
            className="shs-btn-secondary shs-tap inline-flex items-center justify-center w-9 h-9 overflow-hidden cursor-pointer shrink-0 p-0"
            aria-label={
              sessionUser
                ? `Open profile (${sessionUser.login})`
                : "Open profile menu"
            }
            title={sessionUser ? `@${sessionUser.login}` : "Profile"}
          >
            {sessionUser?.avatarUrl ? (
              <img
                src={sessionUser.avatarUrl}
                alt={sessionUser.login}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-4 h-4" />
            )}
          </motion.button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden md:flex flex-col shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto transition-[width] duration-150 ${
            sidebarCollapsed ? "w-[72px] px-2" : "w-[228px] px-3"
          } py-4 gap-1`}
          style={{
            backgroundColor: "var(--surface)",
            borderRight: "1px solid var(--outline)",
          }}
        >
          <nav className="flex flex-col gap-3" aria-label="Primary navigation">
            {NAV_GROUPS.map((groupId) => {
              const items = sidebarRoutes.filter((r) => r.group === groupId);
              if (items.length === 0) return null;
              return (
                <div key={groupId} className="flex flex-col gap-0.5">
                  {!sidebarCollapsed && (
                    <div
                      className="px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-wider"
                      style={{ color: "var(--fg-muted)" }}
                    >
                      {NAV_GROUP_LABELS[groupId]}
                    </div>
                  )}
                  {items.map((item) => {
                    const selected =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={sidebarCollapsed ? item.label : item.description}
                        className={`shs-tap flex items-center ${
                          sidebarCollapsed
                            ? "justify-center h-9.5"
                            : "h-9 px-2.5 gap-2.5"
                        } text-sm font-medium whitespace-nowrap`}
                        style={{
                          backgroundColor: selected
                            ? "var(--primary-soft)"
                            : "transparent",
                          color: selected
                            ? "var(--primary)"
                            : "var(--fg-muted)",
                          borderRadius: "var(--radius-control)",
                          fontWeight: selected ? 700 : 500,
                        }}
                      >
                        <RouteIcon
                          iconKey={item.iconKey}
                          className="w-4 h-4 shrink-0"
                        />
                        {!sidebarCollapsed && (
                          <span className="flex-1 truncate">{item.label}</span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>

          {isBrowsePage && (
            <div className="mt-4 pt-4 border-t shs-divider flex flex-col gap-0.5">
              {!sidebarCollapsed && (
                <div
                  className="px-2.5 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider"
                  style={{ color: "var(--fg-muted)" }}
                >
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
                    className={`shs-tap flex items-center cursor-pointer ${
                      sidebarCollapsed
                        ? "justify-center h-9"
                        : "h-8 px-2.5 gap-2.5 text-left"
                    } text-sm whitespace-nowrap`}
                    style={{
                      backgroundColor:
                        selected && sidebarCollapsed
                          ? "var(--primary-soft)"
                          : "transparent",
                      color: selected ? "var(--fg)" : "var(--fg-muted)",
                      fontWeight: selected ? 600 : 400,
                      borderRadius: "var(--radius-control)",
                    }}
                  >
                    {!sidebarCollapsed && (
                      <span
                        className="w-3.5 h-3.5 inline-flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: selected
                            ? "var(--primary)"
                            : "transparent",
                          border: `1.5px solid ${
                            selected ? "var(--primary)" : "var(--outline)"
                          }`,
                          borderRadius: isBlueprint ? "2px" : "4px",
                          color: "var(--on-primary)",
                        }}
                      >
                        {selected && (
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        )}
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
            <div className="mt-4 pt-4 border-t shs-divider flex flex-col gap-0.5">
              {!sidebarCollapsed && (
                <div
                  className="px-2.5 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider"
                  style={{ color: "var(--fg-muted)" }}
                >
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
                    className={`shs-tap flex items-center cursor-pointer ${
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
                        backgroundColor: selected
                          ? "var(--primary)"
                          : "var(--outline)",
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

        {/* Main Content Viewport — generous bottom clearance for floating PrismCommandBar */}
        <main className="flex-1 min-w-0 pb-36 md:pb-24">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>

      {/* Floating Prismatic Glass Command / Typer Bar */}
      <PrismCommandBar
        onOpenFilters={() => setFilterOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
        user={sessionUser}
      />

      {/* Mobile Bottom Navigation (5 clean items with top active indicator rail) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 grid grid-cols-5 items-stretch"
        style={{
          backgroundColor: "var(--surface)",
          borderTop: "1px solid var(--outline)",
        }}
      >
        {mobileRoutes.map((item) => {
          const selected =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="shs-tap relative flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold whitespace-nowrap"
              style={{
                color: selected ? "var(--primary)" : "var(--fg-muted)",
              }}
            >
              {selected && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-3 h-[2px] rounded-full"
                  style={{ backgroundColor: "var(--primary)" }}
                />
              )}
              <RouteIcon iconKey={item.iconKey} className="w-4 h-4" />
              <span>{item.shortLabel || item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Interactive Filter & Profile Sheets */}
      <FilterSheetModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
      />
      <ProfileSheetModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={sessionUser}
        onSignedOut={() => setSessionUser(null)}
      />
    </div>
  );
}

