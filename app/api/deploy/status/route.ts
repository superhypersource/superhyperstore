import { NextRequest, NextResponse } from "next/server";
import {
  DEPLOY_REPO_NAME,
  DEPLOY_REPO_OWNER,
  DEPLOY_WORKFLOW_PATH,
  githubApiHeaders,
  requireSession,
  serverDeployToken,
} from "@/lib/github-user";
import { isValidDeployTag, mapWorkflowRun } from "@/lib/github-deploy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RawRun {
  id: number;
  run_number?: number;
  status?: string;
  conclusion?: string | null;
  html_url?: string;
  created_at?: string;
  updated_at?: string;
  display_title?: string;
  name?: string;
  path?: string;
  event?: string;
}

interface RawAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
  digest?: string | null;
  content_type?: string;
}

interface RawRelease {
  tag_name?: string;
  name?: string;
  html_url?: string;
  published_at?: string | null;
  assets?: RawAsset[];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET(req: NextRequest) {
  const session = requireSession(req);
  if (!session) {
    return NextResponse.json(
      { error: "Sign in with GitHub to check deployments." },
      { status: 401 },
    );
  }

  const deployToken = serverDeployToken();
  if (!deployToken) {
    return NextResponse.json(
      { error: "Deploy runner is not configured on the web app." },
      { status: 503 },
    );
  }

  const sp = req.nextUrl.searchParams;
  const runId = (sp.get("runId") || "").trim();
  const tag = (sp.get("tag") || "").trim();
  if (!/^\d{1,20}$/.test(runId)) {
    return NextResponse.json({ error: "Invalid run id." }, { status: 400 });
  }
  if (tag && !isValidDeployTag(tag)) {
    return NextResponse.json({ error: "Invalid release tag." }, { status: 400 });
  }

  try {
    const runRes = await fetch(
      `https://api.github.com/repos/${DEPLOY_REPO_OWNER}/${DEPLOY_REPO_NAME}/actions/runs/${runId}`,
      {
        headers: githubApiHeaders(deployToken),
        cache: "no-store",
      },
    );
    if (runRes.status === 404) {
      return NextResponse.json({ error: "Deployment run not found." }, { status: 404 });
    }
    if (!runRes.ok) {
      return NextResponse.json(
        { error: `GitHub Actions returned status ${runRes.status}.` },
        { status: 502 },
      );
    }
    const rawRun = (await runRes.json()) as RawRun;
    if (rawRun.path && rawRun.path !== DEPLOY_WORKFLOW_PATH) {
      return NextResponse.json(
        { error: "That run does not belong to the deploy workflow." },
        { status: 404 },
      );
    }
    if (rawRun.event && rawRun.event !== "workflow_dispatch") {
      return NextResponse.json(
        { error: "That run is not a deployment." },
        { status: 404 },
      );
    }

    const run = mapWorkflowRun(rawRun);
    let apk: {
      name: string;
      size: number;
      downloadUrl: string;
      digest: string | null;
    } | null = null;
    let releaseUrl: string | null = null;
    let releasePending = false;

    if (run.status === "completed" && run.conclusion === "success" && tag) {
      for (let attempt = 0; attempt < 2 && !apk; attempt++) {
        if (attempt > 0) await sleep(1200);
        const relRes = await fetch(
          `https://api.github.com/repos/${DEPLOY_REPO_OWNER}/${DEPLOY_REPO_NAME}/releases/tags/${encodeURIComponent(tag)}`,
          {
            headers: githubApiHeaders(deployToken),
            cache: "no-store",
          },
        );
        if (relRes.status === 404) {
          releasePending = true;
          continue;
        }
        if (!relRes.ok) break;
        const release = (await relRes.json()) as RawRelease;
        releaseUrl = release.html_url || null;
        const asset = (release.assets || []).find(
          (a) => typeof a.name === "string" && a.name.toLowerCase().endsWith(".apk"),
        );
        if (asset && asset.browser_download_url) {
          apk = {
            name: asset.name || "app.apk",
            size: typeof asset.size === "number" ? asset.size : 0,
            downloadUrl: asset.browser_download_url,
            digest: asset.digest ?? null,
          };
          releasePending = false;
        }
      }
    }

    return NextResponse.json(
      {
        ok: true,
        run,
        tag: tag || null,
        apk,
        releaseUrl,
        releasePending,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to reach GitHub Actions to check deployment status." },
      { status: 502 },
    );
  }
}
