"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  DiscoveryPlatform,
  FeedCategory,
  ObtainiumExport,
  SavedRepoRef,
  ThemePreferences,
  TrackedApp,
} from "./types";
import type { BundleModule, BundleRuntime } from "./merge-workflow";

const STORAGE_KEY = "superhyperstore_state_v1";

export const DEFAULT_THEME: ThemePreferences = {
  personality: "hyper",
  mode: "light",
  accent: "cobalt",
  motion: "subtle",
};

interface PersistedState {
  theme: ThemePreferences;
  favourites: SavedRepoRef[];
  starred: SavedRepoRef[];
  recentlyViewed: SavedRepoRef[];
  hiddenKeys: string[];
  trackedApps: TrackedApp[];
  bundleModules: BundleModule[];
  bundleAppName: string;
  bundleTarget: string;
  activeMirrorId: string;
  forgejoHosts: string[];
  installedRuntimePlugins: string[];
  sidebarCollapsed: boolean;
}

const DEFAULT_PERSISTED: PersistedState = {
  theme: DEFAULT_THEME,
  favourites: [],
  starred: [],
  recentlyViewed: [],
  hiddenKeys: [],
  trackedApps: [],
  bundleModules: [
    {
      id: "rustdesk/rustdesk",
      repo: "rustdesk/rustdesk",
      name: "RustDesk",
      runtime: "remote-stream",
      accepts: "stream/rdp",
      outputs: "display/video",
    },
    {
      id: "localsend/localsend",
      repo: "localsend/localsend",
      name: "LocalSend",
      runtime: "native-apk",
      accepts: "file/*",
      outputs: "file/*",
    },
  ],
  bundleAppName: "MySuperApp",
  bundleTarget: "android-shell",
  activeMirrorId: "direct",
  forgejoHosts: ["codeberg.org", "gitea.com"],
  installedRuntimePlugins: [],
  sidebarCollapsed: false,
};

function repoKey(owner: string, repo: string, sourceHost?: string | null): string {
  const host = (sourceHost || "github.com").toLowerCase();
  return `${host}:${owner.toLowerCase()}/${repo.toLowerCase()}`;
}

interface StoreContextValue extends PersistedState {
  platform: DiscoveryPlatform;
  setPlatform: (p: DiscoveryPlatform) => void;
  category: FeedCategory;
  setCategory: (c: FeedCategory) => void;
  maxRamMb: number;
  setMaxRamMb: (ram: number) => void;
  updateTheme: (patch: Partial<ThemePreferences>) => void;
  toggleFavourite: (item: SavedRepoRef) => void;
  isFavourite: (owner: string, repo: string, sourceHost?: string | null) => boolean;
  toggleStarred: (item: SavedRepoRef) => void;
  isStarred: (owner: string, repo: string, sourceHost?: string | null) => boolean;
  recordViewed: (item: SavedRepoRef) => void;
  toggleHidden: (owner: string, repo: string, sourceHost?: string | null) => void;
  isHidden: (owner: string, repo: string, sourceHost?: string | null) => boolean;
  trackApp: (app: TrackedApp) => void;
  removeTrackedApp: (id: string) => void;
  skipUpdate: (id: string, version: string) => void;
  clearSkippedUpdate: (id: string) => void;
  addBundleModule: (mod: Omit<BundleModule, "id">) => void;
  updateBundleModule: (id: string, patch: Partial<Pick<BundleModule, "runtime" | "accepts" | "outputs" | "name">>) => void;
  removeBundleModule: (id: string) => void;
  setBundleAppName: (name: string) => void;
  setBundleTarget: (target: string) => void;
  isInBundle: (repo: string) => boolean;
  importObtainiumJson: (jsonText: string) => { imported: number; skipped: number; error?: string };
  exportObtainiumJson: () => string;
  setActiveMirrorId: (id: string) => void;
  addForgejoHost: (host: string) => void;
  removeForgejoHost: (host: string) => void;
  toggleRuntimePlugin: (pluginId: string) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  resetAllData: () => void;
  hydrated: boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function applyThemeAttributes(theme: ThemePreferences) {
  const root = document.documentElement;
  root.dataset.personality = theme.personality;
  root.dataset.paper = theme.mode;
  root.dataset.accent = theme.accent;
  root.dataset.motion = theme.motion;
  const isDark = theme.mode === "dark" || theme.mode === "oled";
  root.classList.toggle("dark", isDark);
}

function migrateLegacyTheme(raw: unknown): ThemePreferences {
  if (!raw || typeof raw !== "object") return DEFAULT_THEME;
  const obj = raw as Record<string, unknown>;
  const rawPersonality = obj.personality;
  const personality: ThemePreferences["personality"] =
    rawPersonality === "blueprint" ? "blueprint" : "hyper";
  const rawMode = obj.mode;
  const mode: ThemePreferences["mode"] =
    rawMode === "dark" || rawMode === "oled" || rawMode === "light"
      ? rawMode
      : obj.mangaPaper === "night" || obj.classicMode === "dark"
        ? "dark"
        : obj.classicMode === "amoled"
          ? "oled"
          : "light";
  const rawAccent = obj.accent;
  const accent: ThemePreferences["accent"] =
    rawAccent === "cobalt" ||
    rawAccent === "cyan" ||
    rawAccent === "emerald" ||
    rawAccent === "indigo" ||
    rawAccent === "amber" ||
    rawAccent === "mono"
      ? rawAccent
      : "cobalt";
  const rawMotion = obj.motion;
  const motion: ThemePreferences["motion"] =
    rawMotion === "none" || rawMotion === "subtle" || rawMotion === "full"
      ? rawMotion
      : "subtle";
  return { personality, mode, accent, motion };
}

export type { BundleModule, BundleRuntime };

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_PERSISTED);
  const [hydrated, setHydrated] = useState(false);
  const [platform, setPlatform] = useState<DiscoveryPlatform>("All");
  const [category, setCategory] = useState<FeedCategory>("All");
  const [maxRamMb, setMaxRamMb] = useState<number>(8192);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        const migratedTheme = migrateLegacyTheme(parsed.theme);
        const merged: PersistedState = {
          ...DEFAULT_PERSISTED,
          ...parsed,
          theme: migratedTheme,
        };
        setState(merged);
        applyThemeAttributes(merged.theme);
      } else {
        applyThemeAttributes(DEFAULT_THEME);
      }
    } catch {
      applyThemeAttributes(DEFAULT_THEME);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
    applyThemeAttributes(state.theme);
  }, [state, hydrated]);

  const updateTheme = useCallback((patch: Partial<ThemePreferences>) => {
    setState((prev) => ({
      ...prev,
      theme: { ...prev.theme, ...patch },
    }));
  }, []);

  const toggleFavourite = useCallback((item: SavedRepoRef) => {
    const key = repoKey(item.owner, item.repo, item.sourceHost);
    setState((prev) => {
      const exists = prev.favourites.some(
        (f) => repoKey(f.owner, f.repo, f.sourceHost) === key,
      );
      return {
        ...prev,
        favourites: exists
          ? prev.favourites.filter(
              (f) => repoKey(f.owner, f.repo, f.sourceHost) !== key,
            )
          : [{ ...item, savedAt: Date.now() }, ...prev.favourites],
      };
    });
  }, []);

  const isFavourite = useCallback(
    (owner: string, repo: string, sourceHost?: string | null) => {
      const key = repoKey(owner, repo, sourceHost);
      return state.favourites.some(
        (f) => repoKey(f.owner, f.repo, f.sourceHost) === key,
      );
    },
    [state.favourites],
  );

  const toggleStarred = useCallback((item: SavedRepoRef) => {
    const key = repoKey(item.owner, item.repo, item.sourceHost);
    setState((prev) => {
      const exists = prev.starred.some(
        (f) => repoKey(f.owner, f.repo, f.sourceHost) === key,
      );
      return {
        ...prev,
        starred: exists
          ? prev.starred.filter(
              (f) => repoKey(f.owner, f.repo, f.sourceHost) !== key,
            )
          : [{ ...item, savedAt: Date.now() }, ...prev.starred],
      };
    });
  }, []);

  const isStarred = useCallback(
    (owner: string, repo: string, sourceHost?: string | null) => {
      const key = repoKey(owner, repo, sourceHost);
      return state.starred.some(
        (f) => repoKey(f.owner, f.repo, f.sourceHost) === key,
      );
    },
    [state.starred],
  );

  const recordViewed = useCallback((item: SavedRepoRef) => {
    const key = repoKey(item.owner, item.repo, item.sourceHost);
    setState((prev) => {
      const filtered = prev.recentlyViewed.filter(
        (f) => repoKey(f.owner, f.repo, f.sourceHost) !== key,
      );
      return {
        ...prev,
        recentlyViewed: [{ ...item, savedAt: Date.now() }, ...filtered].slice(0, 40),
      };
    });
  }, []);

  const toggleHidden = useCallback(
    (owner: string, repo: string, sourceHost?: string | null) => {
      const key = repoKey(owner, repo, sourceHost);
      setState((prev) => ({
        ...prev,
        hiddenKeys: prev.hiddenKeys.includes(key)
          ? prev.hiddenKeys.filter((k) => k !== key)
          : [...prev.hiddenKeys, key],
      }));
    },
    [],
  );

  const isHidden = useCallback(
    (owner: string, repo: string, sourceHost?: string | null) => {
      return state.hiddenKeys.includes(repoKey(owner, repo, sourceHost));
    },
    [state.hiddenKeys],
  );

  const trackApp = useCallback((app: TrackedApp) => {
    setState((prev) => {
      const exists = prev.trackedApps.some((a) => a.id === app.id);
      return {
        ...prev,
        trackedApps: exists
          ? prev.trackedApps.map((a) => (a.id === app.id ? app : a))
          : [app, ...prev.trackedApps],
      };
    });
  }, []);

  const removeTrackedApp = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      trackedApps: prev.trackedApps.filter((a) => a.id !== id),
    }));
  }, []);

  const skipUpdate = useCallback((id: string, version: string) => {
    setState((prev) => ({
      ...prev,
      trackedApps: prev.trackedApps.map((a) =>
        a.id === id ? { ...a, skippedVersion: version } : a,
      ),
    }));
  }, []);

  const clearSkippedUpdate = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      trackedApps: prev.trackedApps.map((a) =>
        a.id === id ? { ...a, skippedVersion: null } : a,
      ),
    }));
  }, []);

  const addBundleModule = useCallback((mod: Omit<BundleModule, "id">) => {
    const id = mod.repo.trim().toLowerCase();
    if (!id) return;
    setState((prev) => {
      if (prev.bundleModules.some((m) => m.id === id)) return prev;
      return {
        ...prev,
        bundleModules: [...prev.bundleModules, { ...mod, id }],
      };
    });
  }, []);

  const updateBundleModule = useCallback(
    (
      id: string,
      patch: Partial<Pick<BundleModule, "runtime" | "accepts" | "outputs" | "name">>,
    ) => {
      setState((prev) => ({
        ...prev,
        bundleModules: prev.bundleModules.map((m) =>
          m.id === id ? { ...m, ...patch } : m,
        ),
      }));
    },
    [],
  );

  const removeBundleModule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      bundleModules: prev.bundleModules.filter((m) => m.id !== id),
    }));
  }, []);

  const setBundleAppName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, bundleAppName: name }));
  }, []);

  const setBundleTarget = useCallback((target: string) => {
    setState((prev) => ({ ...prev, bundleTarget: target }));
  }, []);

  const isInBundle = useCallback(
    (repo: string) => {
      const id = repo.trim().toLowerCase();
      return state.bundleModules.some((m) => m.id === id);
    },
    [state.bundleModules],
  );

  const importObtainiumJson = useCallback((jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<ObtainiumExport>;
      if (!Array.isArray(parsed.apps)) {
        return { imported: 0, skipped: 0, error: "Expected an Obtainium export with an apps array." };
      }
      let imported = 0;
      let skipped = 0;
      const newApps: TrackedApp[] = [];
      for (const entry of parsed.apps) {
        if (!entry?.url || !entry?.name) {
          skipped++;
          continue;
        }
        const match = /^https?:\/\/([^/]+)\/([^/]+)\/([^/?#]+)/i.exec(entry.url);
        if (!match) {
          skipped++;
          continue;
        }
        const host = match[1].toLowerCase();
        const owner = match[2];
        const repo = match[3].replace(/\.git$/i, "");
        newApps.push({
          id: entry.id || `${owner}/${repo}`,
          owner,
          repo,
          fullName: `${owner}/${repo}`,
          name: entry.name,
          avatarUrl: host === "github.com" ? `https://github.com/${owner}.png?size=96` : "",
          installedVersion: entry.installedVersion || "0.0.0",
          latestVersion: entry.latestVersion || null,
          sourceHost: host === "github.com" ? null : host,
          updateAvailable:
            Boolean(entry.latestVersion) &&
            entry.latestVersion !== entry.installedVersion,
          lastCheckedAt: Date.now(),
        });
        imported++;
      }
      if (newApps.length > 0) {
        setState((prev) => {
          const byId = new Map(prev.trackedApps.map((a) => [a.id, a]));
          for (const a of newApps) byId.set(a.id, a);
          return { ...prev, trackedApps: Array.from(byId.values()) };
        });
      }
      return { imported, skipped };
    } catch {
      return { imported: 0, skipped: 0, error: "Invalid JSON format." };
    }
  }, []);

  const exportObtainiumJson = useCallback(() => {
    const payload: ObtainiumExport = {
      apps: state.trackedApps.map((a) => ({
        id: a.id,
        url: `https://${a.sourceHost || "github.com"}/${a.owner}/${a.repo}`,
        author: a.owner,
        name: a.name,
        installedVersion: a.installedVersion,
        latestVersion: a.latestVersion || a.installedVersion,
        apkUrls: a.downloadUrl ? JSON.stringify([[a.repo, a.downloadUrl]]) : "[]",
        preferredApkIndex: 0,
        additionalSettings: "{}",
      })),
    };
    return JSON.stringify(payload, null, 2);
  }, [state.trackedApps]);

  const setActiveMirrorId = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeMirrorId: id }));
  }, []);

  const addForgejoHost = useCallback((rawHost: string) => {
    const cleaned = rawHost
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "");
    if (!cleaned || !cleaned.includes(".")) return;
    setState((prev) => ({
      ...prev,
      forgejoHosts: prev.forgejoHosts.includes(cleaned)
        ? prev.forgejoHosts
        : [...prev.forgejoHosts, cleaned],
    }));
  }, []);

  const removeForgejoHost = useCallback((host: string) => {
    setState((prev) => ({
      ...prev,
      forgejoHosts: prev.forgejoHosts.filter((h) => h !== host),
    }));
  }, []);

  const toggleRuntimePlugin = useCallback((pluginId: string) => {
    setState((prev) => ({
      ...prev,
      installedRuntimePlugins: prev.installedRuntimePlugins.includes(pluginId)
        ? prev.installedRuntimePlugins.filter((id) => id !== pluginId)
        : [...prev.installedRuntimePlugins, pluginId],
    }));
  }, []);

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setState((prev) => ({ ...prev, sidebarCollapsed: collapsed }));
  }, []);

  const resetAllData = useCallback(() => {
    setState(DEFAULT_PERSISTED);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    applyThemeAttributes(DEFAULT_THEME);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        ...state,
        platform,
        setPlatform,
        category,
        setCategory,
        maxRamMb,
        setMaxRamMb,
        updateTheme,
        toggleFavourite,
        isFavourite,
        toggleStarred,
        isStarred,
        recordViewed,
        toggleHidden,
        isHidden,
        trackApp,
        removeTrackedApp,
        skipUpdate,
        clearSkippedUpdate,
        addBundleModule,
        updateBundleModule,
        removeBundleModule,
        setBundleAppName,
        setBundleTarget,
        isInBundle,
        importObtainiumJson,
        exportObtainiumJson,
        setActiveMirrorId,
        addForgejoHost,
        removeForgejoHost,
        toggleRuntimePlugin,
        setSidebarCollapsed,
        resetAllData,
        hydrated,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
