import { NextRequest, NextResponse } from "next/server";
import {
  DEPLOY_REPO_NAME,
  DEPLOY_REPO_OWNER,
  DEPLOY_WORKFLOW_FILE,
  githubApiHeaders,
  normalizeRepoFullName,
  requireSession,
  serverDeployToken,
} from "@/lib/github-user";
import {
  mapWorkflowRun,
  sanitizeAppName,
  sanitizeSlug,
  validateStartUrl,
} from "@/lib/github-deploy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

interface DeployRateState {
  __shsDeployAttempts?: Map<string, number[]>;
}

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_DISPATCHES = 5;

function reserveDispatch(login: string): { ok: true; release: () => void } | { ok: false } {
  const state = globalThis as unknown as DeployRateState;
  if (!state.__shsDeployAttempts) state.__shsDeployAttempts = new Map();
  const map = state.__shsDeployAttempts;
  const now = Date.now();
  const recent = (map.get(login) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_DISPATCHES) {
    map.set(login, recent);
    return { ok: false };
  }
  recent.push(now);
  map.set(login, recent);
  return {
    ok: true,
    release: () => {
      const current = map.get(login) || [];
      const idx = current.lastIndexOf(now);
      if (idx >= 0) current.splice(idx, 1);
      map.set(login, current);
    },
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface GithubRepoPermission {
  private?: boolean;
  archived?: boolean;
  disabled?: boolean;
  full_name?: string;
  permissions?: { admin?: boolean; maintain?: boolean; push?: boolean };
}

export async function POST(req: NextRequest) {
  const session = requireSession(req);
  if (!session) {
    return NextResponse.json(
      { error: "Sign in with GitHub before deploying a project." },
      { status: 401 },
    );
  }

  let body: {
    repoFullName?: unknown;
    startUrl?: unknown;
    appName?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const repoFullName =
    typeof body.repoFullName === "string"
      ? normalizeRepoFullName(body.repoFullName)
      : null;
  if (!repoFullName) {
    return NextResponse.json(
      { error: "Select a valid GitHub repository." },
      { status: 400 },
    );
  }
  const [repoOwner, repoName] = repoFullName.split("/");

  const urlResult = validateStartUrl(body.startUrl);
  if (!urlResult.ok) {
    return NextResponse.json({ error: urlResult.error }, { status: 400 });
  }
  const startUrl = urlResult.url;
  const appName = sanitizeAppName(
    typeof body.appName === "string" ? body.appName : "",
    repoName,
  );
  const slug = sanitizeSlug(repoName || appName);

  const deployToken = serverDeployToken();
  if (!deployToken) {
    return NextResponse.json(
      {
        error:
          "Deploy runner is not configured. Set DEPLOY_GITHUB_TOKEN (Actions read/write) on the web app.",
      },
      { status: 503 },
    );
  }

  // Confirm the signed-in user actually owns/can push to this repository and
  // that the public build runner is allowed to fetch it.
  try {
    const repoRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}`,
      {
        headers: githubApiHeaders(session.token),
        cache: "no-store",
      },
    );
    if (repoRes.status === 404) {
      return NextResponse.json(
        { error: `GitHub repository ${repoFullName} was not found.` },
        { status: 404 },
      );
    }
    if (!repoRes.ok) {
      return NextResponse.json(
        { error: `Could not verify repository access (GitHub status ${repoRes.status}).` },
        { status: repoRes.status === 401 ? 401 : 502 },
      );
    }
    const repo = (await repoRes.json()) as GithubRepoPermission;
    const canWrite = Boolean(
      repo.permissions?.admin || repo.permissions?.maintain || repo.permissions?.push,
    );
    if (!canWrite) {
      return NextResponse.json(
        { error: `You need push access to ${repoFullName} to deploy it.` },
        { status: 403 },
      );
    }
    if (repo.private) {
      return NextResponse.json(
        {
          error:
            "Private repositories are not supported by the public build runner yet. Make the repo public or attach a release APK manually.",
        },
        { status: 400 },
      );
    }
    if (repo.archived || repo.disabled) {
      return NextResponse.json(
        { error: "Archived or disabled repositories cannot be deployed." },
        { status: 400 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Unable to reach GitHub to verify the repository." },
      { status: 502 },
    );
  }

  const reservation = reserveDispatch(session.user.login);
  if (!reservation.ok) {
    return NextResponse.json(
      { error: "Deploy limit reached (5 builds per 10 minutes). Try again later." },
      { status: 429 },
    );
  }

  const dispatchStartedAt = Date.now();
  const dispatchUrl = `https://api.github.com/repos/${DEPLOY_REPO_OWNER}/${DEPLOY_REPO_NAME}/actions/workflows/${DEPLOY_WORKFLOW_FILE}/dispatches`;

  try {
    const dispatchRes = await fetch(dispatchUrl, {
      method: "POST",
      headers: {
        ...githubApiHeaders(deployToken),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ref: "main",
        inputs: {
          app_name: appName,
          start_url: startUrl,
          slug,
          source_repo: repoFullName,
        },
      }),
      cache: "no-store",
    });

    if (dispatchRes.status !== 204) {
      reservation.release();
      const detail = (await dispatchRes.text().catch(() => "")).slice(0, 300);

      if (dispatchRes.status === 404) {
        return NextResponse.json(
          {
            error:
              "Deploy workflow is not available on the main branch yet, or the server token cannot access Actions. " +
              "Push .github/workflows/deploy-web-apk.yml and configure DEPLOY_GITHUB_TOKEN with Actions read/write.",
          },
          { status: 503 },
        );
      }
      if (dispatchRes.status === 403) {
        return NextResponse.json(
          {
            error:
              "The server deploy token does not have permission to dispatch GitHub Actions workflows. " +
              "Set DEPLOY_GITHUB_TOKEN with Actions read/write on superhypersource/superhyperstore.",
          },
          { status: 503 },
        );
      }
      if (dispatchRes.status === 401) {
        return NextResponse.json(
          { error: "The server deploy token is invalid or expired." },
          { status: 503 },
        );
      }
      if (dispatchRes.status === 422) {
        return NextResponse.json(
          { error: `GitHub rejected the workflow inputs: ${detail || "validation failed"}` },
          { status: 400 },
        );
      }
      return NextResponse.json(
        {
          error: `GitHub workflow dispatch failed (status ${dispatchRes.status}): ${detail}`,
        },
        { status: 502 },
      );
    }

    // workflow_dispatch returns 204 with no run id. Look up the run that was
    // just queued for this repository/user.
    let run = null as ReturnType<typeof mapWorkflowRun> | null;
    const runsUrl =
      `https://api.github.com/repos/${DEPLOY_REPO_OWNER}/${DEPLOY_REPO_NAME}/actions/workflows/${DEPLOY_WORKFLOW_FILE}/runs` +
      `?event=workflow_dispatch&branch=main&per_page=10`;

    for (let attempt = 0; attempt < 6; attempt++) {
      await sleep(attempt === 0 ? 700 : 900);
      try {
        const runsRes = await fetch(runsUrl, {
          headers: githubApiHeaders(deployToken),
          cache: "no-store",
        });
        if (!runsRes.ok) continue;
        const runsPayload = (await runsRes.json()) as {
          workflow_runs?: Array<{
            id: number;
            run_number?: number;
            status?: string;
            conclusion?: string | null;
            html_url?: string;
            created_at?: string;
            updated_at?: string;
            display_title?: string;
            name?: string;
          }>;
        };
        const candidates = (runsPayload.workflow_runs || []).filter((r) => {
          const created = r.created_at ? Date.parse(r.created_at) : 0;
          if (!created || created < dispatchStartedAt - 5000) return false;
          if (r.display_title && r.display_title.includes(repoFullName)) return true;
          return !r.display_title;
        });
        if (candidates.length > 0) {
          candidates.sort(
            (a, b) => Date.parse(b.created_at || "") - Date.parse(a.created_at || ""),
          );
          run = mapWorkflowRun(candidates[0]);
          break;
        }
      } catch {
        // retry lookup
      }
    }

    if (!run) {
      return NextResponse.json({
        ok: true,
        pending: true,
        message:
          "Deployment was dispatched, but GitHub has not listed the run yet. Check the Actions page in a moment.",
        actionsUrl: `https://github.com/${DEPLOY_REPO_OWNER}/${DEPLOY_REPO_NAME}/actions/workflows/${DEPLOY_WORKFLOW_FILE}`,
        slug,
        appName,
        sourceRepo: repoFullName,
        startUrl,
      });
    }

    return NextResponse.json({
      ok: true,
      pending: false,
      run,
      runId: run.id,
      runNumber: run.runNumber,
      slug,
      appName,
      sourceRepo: repoFullName,
      startUrl,
      tag: `webapk-${slug}-${run.runNumber}`,
    });
  } catch {
    reservation.release();
    return NextResponse.json(
      { error: "Unable to reach GitHub Actions to start the deployment." },
      { status: 502 },
    );
  }
}
