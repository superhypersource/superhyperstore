import { NextRequest, NextResponse } from "next/server";
import { REGISTRY_BASE_URL } from "@/lib/server-api";
import { runtimeTrackFromId } from "@/lib/superhyper";
import type { SponsorSlot, SuperHyperAppManifest } from "@/lib/types";

interface RawRegistryApp {
  schema_version?: string;
  name: string;
  summary?: string | null;
  package_id: string;
  version: string;
  type: string;
  runtime_track?: string;
  source_builder?: string | null;
  artifact_type?: string;
  repo_url?: string | null;
  release_tag?: string | null;
  download_url?: string | null;
  sha256?: string | null;
  min_ram_mb?: number | null;
  max_apk_mb?: number | null;
  token_mode?: string | null;
  token_badge?: string | null;
  ram_tier?: string | null;
  ai_runtime_required?: string | null;
  quality_score?: number | null;
  developer: {
    github: string;
    upi_id?: string | null;
    sponsor_url?: string | null;
  };
}

interface RawSponsorSlot {
  id: string;
  placement?: string;
  title: string;
  tagline: string;
  cta_label: string;
  target_url: string;
  badge?: string;
  active?: boolean;
  expires_at?: string | null;
}

export async function GET(req: NextRequest) {
  const maxRamParam = req.nextUrl.searchParams.get("maxRamMb");
  const maxRamMb = maxRamParam ? Number(maxRamParam) : null;

  try {
    const [appsRes, sponsorsRes] = await Promise.allSettled([
      fetch(`${REGISTRY_BASE_URL}/apps.json`, {
        next: { revalidate: 300 },
        headers: { Accept: "application/json" },
      }),
      fetch(`${REGISTRY_BASE_URL}/sponsors.json`, {
        next: { revalidate: 300 },
        headers: { Accept: "application/json" },
      }),
    ]);

    let apps: SuperHyperAppManifest[] = [];
    let generatedAt: string | null = null;
    let schemaVersion = "0.2";

    if (appsRes.status === "fulfilled" && appsRes.value.ok) {
      const data = (await appsRes.value.json()) as {
        schema_version?: string;
        generated_at?: string;
        apps?: RawRegistryApp[];
      };
      schemaVersion = data.schema_version ?? "0.2";
      generatedAt = data.generated_at ?? null;
      apps = (data.apps ?? []).map((item) => ({
        schemaVersion: item.schema_version ?? "0.2",
        name: item.name,
        summary: item.summary ?? null,
        packageId: item.package_id,
        version: item.version,
        type: item.type,
        runtimeTrack: runtimeTrackFromId(item.runtime_track),
        sourceBuilder: item.source_builder ?? null,
        artifactType: item.artifact_type ?? ".apk",
        repoUrl: item.repo_url ?? null,
        releaseTag: item.release_tag ?? null,
        downloadUrl: item.download_url ?? null,
        sha256: item.sha256 ?? null,
        minRamMb: item.min_ram_mb ?? null,
        maxApkMb: item.max_apk_mb ?? null,
        tokenMode: item.token_mode ?? null,
        tokenBadge: item.token_badge ?? null,
        ramTier: item.ram_tier ?? null,
        aiRuntimeRequired: item.ai_runtime_required ?? null,
        qualityScore: item.quality_score ?? null,
        developer: {
          github: item.developer?.github ?? "unknown",
          upiId: item.developer?.upi_id ?? null,
          sponsorUrl: item.developer?.sponsor_url ?? null,
        },
      }));
    }

    if (maxRamMb !== null && Number.isFinite(maxRamMb) && maxRamMb > 0) {
      apps = apps.filter((a) => (a.minRamMb ?? 0) <= maxRamMb);
    }

    let sponsors: SponsorSlot[] = [];
    if (sponsorsRes.status === "fulfilled" && sponsorsRes.value.ok) {
      const data = (await sponsorsRes.value.json()) as {
        slots?: RawSponsorSlot[];
      };
      const now = Date.now();
      sponsors = (data.slots ?? [])
        .filter((s) => {
          if (s.active === false) return false;
          if (s.expires_at) {
            const exp = Date.parse(s.expires_at);
            if (!Number.isNaN(exp) && exp < now) return false;
          }
          return true;
        })
        .map((s) => ({
          id: s.id,
          placement: s.placement ?? "home_featured",
          title: s.title,
          tagline: s.tagline,
          ctaLabel: s.cta_label,
          targetUrl: s.target_url,
          badge: s.badge ?? "Sponsor",
          active: true,
          expiresAt: s.expires_at ?? null,
        }));
    }

    return NextResponse.json({
      schemaVersion,
      generatedAt,
      apps,
      sponsors,
      registryUrl: REGISTRY_BASE_URL,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load SuperHyperStore CDN registry." },
      { status: 502 },
    );
  }
}
