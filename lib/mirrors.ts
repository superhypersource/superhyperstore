import type { MirrorConfig } from "./types";

export const BUNDLED_MIRRORS: MirrorConfig[] = [
  {
    id: "direct",
    name: "Direct GitHub",
    urlTemplate: null,
    type: "OFFICIAL",
    trafficKinds: ["RELEASE_ASSET", "RAW_FILE"],
    status: "UNKNOWN",
  },
  {
    id: "fastly_jsdelivr",
    name: "fastly.jsdelivr.net",
    urlTemplate: "https://fastly.jsdelivr.net/gh/{owner}/{repo}@{ref}/{path}",
    type: "COMMUNITY",
    trafficKinds: ["RAW_FILE"],
    status: "UNKNOWN",
  },
  {
    id: "ghfast_top",
    name: "ghfast.top",
    urlTemplate: "https://ghfast.top/{url}",
    type: "COMMUNITY",
    trafficKinds: ["RELEASE_ASSET", "RAW_FILE"],
    status: "UNKNOWN",
  },
  {
    id: "gh_proxy_com",
    name: "gh-proxy.com",
    urlTemplate: "https://gh-proxy.com/{url}",
    type: "COMMUNITY",
    trafficKinds: ["RELEASE_ASSET", "RAW_FILE"],
    status: "UNKNOWN",
  },
  {
    id: "moeyy_xyz",
    name: "github.moeyy.xyz",
    urlTemplate: "https://github.moeyy.xyz/{url}",
    type: "COMMUNITY",
    trafficKinds: ["RELEASE_ASSET", "RAW_FILE"],
    status: "UNKNOWN",
  },
  {
    id: "ghps_cc",
    name: "ghps.cc",
    urlTemplate: "https://ghps.cc/{url}",
    type: "COMMUNITY",
    trafficKinds: ["RELEASE_ASSET", "RAW_FILE"],
    status: "UNKNOWN",
  },
  {
    id: "gh_99988866_xyz",
    name: "gh.api.99988866.xyz",
    urlTemplate: "https://gh.api.99988866.xyz/{url}",
    type: "COMMUNITY",
    trafficKinds: ["RELEASE_ASSET", "RAW_FILE"],
    status: "UNKNOWN",
  },
];

export function rewriteAssetUrl(url: string, mirrorId: string): string {
  if (!mirrorId || mirrorId === "direct") return url;
  if (!url.startsWith("https://github.com/")) return url;
  const mirror = BUNDLED_MIRRORS.find((m) => m.id === mirrorId);
  if (!mirror || !mirror.urlTemplate || !mirror.trafficKinds.includes("RELEASE_ASSET")) {
    return url;
  }
  return mirror.urlTemplate.replace("{url}", url);
}
