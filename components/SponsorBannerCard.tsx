"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";
import type { SponsorSlot } from "@/lib/types";

export function SponsorBannerCard({ slot }: { slot: SponsorSlot }) {
  return (
    <a
      href={slot.targetUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="komi-card-interactive komi-screentone-bg block p-5 sm:p-6 group"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-xs" style={{ color: "var(--fg-muted)" }}>
            <span className="komi-stamp px-2 py-0.5 text-[11px]">
              <span>{slot.badge}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Zero-tracking sponsor</span>
          </div>
          <h3 className="font-display text-xl sm:text-2xl leading-tight text-balance">
            {slot.title}
          </h3>
          <p className="text-sm leading-relaxed max-w-2xl" style={{ color: "var(--fg-muted)" }}>
            {slot.tagline}
          </p>
        </div>

        <div className="shrink-0">
          <span className="komi-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold whitespace-nowrap">
            <span>{slot.ctaLabel}</span>
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </a>
  );
}
