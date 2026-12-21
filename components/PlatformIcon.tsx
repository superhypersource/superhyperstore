"use client";

import React from "react";
import {
  Globe,
  Laptop,
  Monitor,
  Smartphone,
  Terminal,
} from "lucide-react";
import type { DiscoveryPlatform } from "@/lib/types";

export function platformLabel(p: DiscoveryPlatform): string {
  switch (p) {
    case "All":
      return "All";
    case "Android":
      return "Android";
    case "Windows":
      return "Windows";
    case "Macos":
      return "macOS";
    case "Linux":
      return "Linux";
    case "Ios":
      return "iOS";
  }
}

export function PlatformIcon({
  platform,
  className = "w-3.5 h-3.5",
}: {
  platform: DiscoveryPlatform;
  className?: string;
}) {
  switch (platform) {
    case "Android":
      return <Smartphone className={className} />;
    case "Windows":
      return <Monitor className={className} />;
    case "Macos":
      return <Laptop className={className} />;
    case "Linux":
      return <Terminal className={className} />;
    case "Ios":
      return <Smartphone className={className} />;
    default:
      return <Globe className={className} />;
  }
}
