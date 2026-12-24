"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowUp,
  Search,
  SlidersHorizontal,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store-context";
import {
  countActiveStoreFilters,
  resolveCommandDestination,
} from "@/lib/nav-config";
import type { ProfileSessionUser } from "./ProfileMenuPopover";

export function PrismCommandBar({
  onOpenFilters,
  onOpenProfile,
  user,
}: {
  onOpenFilters: () => void;
  onOpenProfile: () => void;
  user: ProfileSessionUser | null;
}) {
  const router = useRouter();
  const { platform, category, maxRamMb, forgejoHosts, theme } = useStore();
  const [query, setQuery] = useState("");
  const [minimized, setMinimized] = useState(false);

  const activeFilters = countActiveStoreFilters({
    platform,
    category,
    maxRamMb,
  });
  const reduceMotion = theme.motion === "none";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dest = resolveCommandDestination(query, forgejoHosts);
    router.push(dest);
    setQuery("");
  };

  if (minimized) {
    return (
      <div className="fixed bottom-16 md:bottom-5 right-3 sm:right-5 z-30">
        <motion.button
          type="button"
          whileTap={reduceMotion ? undefined : { scale: 0.9 }}
          onClick={() => setMinimized(false)}
          aria-label="Open command bar"
          className="shs-prism-bar-shell cursor-pointer"
        >
          <span className="shs-prism-bar-inner h-10 px-3.5 flex items-center gap-2 text-xs font-semibold">
            <span className="shs-prism-constellation" aria-hidden="true" />
            <Search className="w-3.5 h-3.5 relative z-10" style={{ color: "var(--primary)" }} />
            <span className="relative z-10">Command</span>
          </span>
        </motion.button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-[64px] md:bottom-4 inset-x-0 z-30 px-2.5 sm:px-4 pointer-events-none flex justify-center">
      <div className="w-full max-w-[680px] pointer-events-auto">
        <form
          onSubmit={handleSubmit}
          aria-label="Quick search and command bar"
          className="shs-prism-bar-shell"
        >
          <div className="shs-prism-bar-inner flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 h-[50px] sm:h-[54px]">
            {/* Drifting constellation / glass sheen layer */}
            <div className="shs-prism-constellation" aria-hidden="true" />

            {/* Left Filter Button */}
            <motion.button
              type="button"
              whileTap={reduceMotion ? undefined : { scale: 0.88 }}
              onClick={onOpenFilters}
              aria-label={
                activeFilters > 0
                  ? `Open filters (${activeFilters} active)`
                  : "Open filters"
              }
              title="Filters"
              className="relative z-10 h-9 w-9 sm:w-auto sm:px-3 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shs-tap rounded-full"
              style={{
                backgroundColor:
                  activeFilters > 0 ? "var(--primary)" : "var(--surface-well)",
                color: activeFilters > 0 ? "var(--on-primary)" : "var(--fg)",
                border: "1px solid var(--outline)",
              }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline text-xs font-semibold">
                Filter
              </span>
              {activeFilters > 0 && (
                <span
                  className="absolute -top-1 -right-1 sm:static text-[10px] font-mono-code font-bold leading-none min-w-[16px] h-4 px-1 inline-flex items-center justify-center rounded-full"
                  style={{
                    backgroundColor: "var(--surface)",
                    color: "var(--primary)",
                    border: "1px solid var(--primary)",
                  }}
                >
                  {activeFilters}
                </span>
              )}
            </motion.button>

            {/* Center Glowing Typer Input */}
            <div className="relative z-10 flex-1 min-w-0 flex items-center gap-2 px-1">
              <Sparkles
                className="w-3.5 h-3.5 shrink-0 hidden sm:block opacity-75"
                style={{ color: "var(--primary)" }}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search apps, owner/repo, or type alm / deploy..."
                aria-label="Search apps or jump to route"
                className="w-full bg-transparent border-0 outline-none text-xs sm:text-sm font-medium placeholder:opacity-65 min-w-0"
                style={{ color: "var(--fg)" }}
              />
              {query && (
                <motion.button
                  type="button"
                  whileTap={reduceMotion ? undefined : { scale: 0.85 }}
                  onClick={() => setQuery("")}
                  aria-label="Clear command input"
                  className="w-6 h-6 inline-flex items-center justify-center rounded-full cursor-pointer shrink-0 opacity-70 hover:opacity-100"
                  style={{ color: "var(--fg)" }}
                >
                  <X className="w-3.5 h-3.5" />
                </motion.button>
              )}
            </div>

            {/* Right Action Cluster: Submit + Profile + Minimize */}
            <div className="relative z-10 flex items-center gap-1.5 shrink-0">
              <motion.button
                type="submit"
                whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                aria-label="Run search or jump to route"
                title="Go"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer shrink-0 shs-tap"
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--on-primary)",
                }}
              >
                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
              </motion.button>

              <motion.button
                type="button"
                whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                onClick={onOpenProfile}
                aria-label={user ? `Profile (${user.login})` : "Open profile menu"}
                title={user ? `@${user.login}` : "Profile"}
                className="w-9 h-9 rounded-full overflow-hidden inline-flex items-center justify-center cursor-pointer shrink-0 shs-tap"
                style={{
                  backgroundColor: "var(--surface-well)",
                  color: "var(--fg)",
                  border: "1px solid var(--outline)",
                }}
              >
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.login}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </motion.button>

              <motion.button
                type="button"
                whileTap={reduceMotion ? undefined : { scale: 0.85 }}
                onClick={() => setMinimized(true)}
                aria-label="Minimize command bar"
                title="Hide bar"
                className="hidden sm:inline-flex w-7 h-7 rounded-full items-center justify-center cursor-pointer shrink-0 opacity-60 hover:opacity-100"
                style={{ color: "var(--fg-muted)" }}
              >
                <X className="w-3.5 h-3.5" />
              </motion.button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
