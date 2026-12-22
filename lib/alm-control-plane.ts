export const ALM_SCHEMA_VERSION = "superhyper.alm/v1" as const;
export const ALM_ORGS = ["superhypersource", "1nsharma-labs"] as const;
export type AlmOrgLogin = (typeof ALM_ORGS)[number];

export type AlmStageId =
  | "discovery"
  | "orchestration"
  | "automation"
  | "security"
  | "sandbox"
  | "release";

export type RamTierId = "4gb" | "8gb" | "16gb";

export interface AlmStageDefinition {
  id: AlmStageId;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  summary: string;
  guardrail: string;
  outputs: string[];
  /** Mentioned blueprint names that are not yet public repos on GitHub */
  plannedSlots: Array<{
    name: string;
    org: AlmOrgLogin;
    purpose: string;
  }>;
}

export interface AlmRepoRecord {
  org: AlmOrgLogin;
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  language: string | null;
  license: string | null;
  stars: number;
  forks: number;
  defaultBranch: string;
  pushedAt: string | null;
  topics: string[];
  archived: boolean;
  isFork: boolean;
  stage: AlmStageId;
  isDomainBlock: boolean;
  roleLabel: string;
}

export interface AlmOrgSummary {
  login: AlmOrgLogin;
  name: string;
  description: string;
  htmlUrl: string;
  avatarUrl: string | null;
  publicRepos: number;
  source: "live" | "unavailable";
  error?: string;
}

export interface DualOrgEdge {
  from: string;
  to: string;
  label: string;
  kind: "manifest" | "security" | "mcp" | "release" | "runtime";
}

export interface AlmApiResponse {
  orgs: AlmOrgSummary[];
  repos: AlmRepoRecord[];
  stages: AlmStageDefinition[];
  edges: DualOrgEdge[];
  rateLimited: boolean;
  partialErrors: string[];
  fetchedAt: string;
}

export interface SmartRouterConfig {
  schema: "superhyper.router/v1";
  profile: RamTierId;
  hardwareLabel: string;
  maxRamBudgetMb: number;
  mode: "local-first-hybrid";
  localSlm: {
    engine: string;
    modelId: string;
    quantization: string;
    estimatedDownloadMb: number;
    contextWindow: number;
    threads: number;
    endpoint: string;
    useFor: string[];
  };
  cloudFallback: Array<{
    provider: string;
    model: string;
    apiKeyEnv: string;
    useFor: string[];
    maxCostPerRequestUsd: number;
  }>;
  guardrails: {
    secretScanner: string;
    promptFirewall: string;
    tokenBudgetFirewall: string;
    vramOptimizer: string;
    requireEnvOnlyKeys: true;
  };
}

export interface AlmManifest {
  schema: typeof ALM_SCHEMA_VERSION;
  generatedAt: string;
  controlPlane: {
    name: string;
    mode: "local-first-zero-server-cost";
    organizations: string[];
    workflowFile: string;
    agentInstructionsFile: string;
    discoveryScript: string;
  };
  stages: Array<{
    id: AlmStageId;
    order: number;
    title: string;
    guardrail: string;
    outputs: string[];
    liveRepos: Array<{
      fullName: string;
      url: string;
      language: string | null;
      role: string;
      stage: AlmStageId;
    }>;
    plannedSlots: Array<{
      name: string;
      org: AlmOrgLogin;
      purpose: string;
      status: "planned-or-private";
    }>;
  }>;
  domainBlocks: Array<{
    fullName: string;
    url: string;
    language: string | null;
    description: string | null;
  }>;
  connections: DualOrgEdge[];
  routerProfile: Pick<SmartRouterConfig, "profile" | "maxRamBudgetMb" | "localSlm" | "guardrails">;
}

export const ALM_STAGES: AlmStageDefinition[] = [
  {
    id: "discovery",
    order: 1,
    title: "Discovery & Ideation",
    shortTitle: "Discovery",
    subtitle: "Architecture graphs, web intelligence & repo composition",
    summary:
      "Scans trending open-source projects, parses AST dependency graphs, and stitches UI ideas into composable browser prototypes before writing heavy boilerplate.",
    guardrail: "Read-only metadata & AST inspection before cloning untrusted code.",
    outputs: ["architecture-graph.json", "DESIGN.md", "prototype-bundle"],
    plannedSlots: [
      {
        name: "github-viral-repo-engine",
        org: "1nsharma-labs",
        purpose: "Automated viral repo discovery & scoring feed",
      },
    ],
  },
  {
    id: "orchestration",
    order: 2,
    title: "Orchestration & Memory",
    shortTitle: "Orchestrate",
    subtitle: "Multi-agent mesh, MCP hub & shared blackboard",
    summary:
      "Connects specialized agents and tools over a single stdio/HTTP Model Context Protocol (MCP) contract so repos share state, skills, and context without vendor lock-in.",
    guardrail: "Least-privilege MCP tool scopes with explicit repo allowlists.",
    outputs: ["mcp-registry.json", "blackboard-state", "agent-skills"],
    plannedSlots: [],
  },
  {
    id: "automation",
    order: 3,
    title: "Coding & Git Automation",
    shortTitle: "Code & Git",
    subtitle: "CLI runners, Git workbenches & self-healing daemons",
    summary:
      "Runs low-overhead terminal workflows, automated branch/PR hygiene, ADB device checks, and error-intercepting recovery loops tuned for 8GB RAM laptops.",
    guardrail: "PR-only automation; never push unverified commits directly to main.",
    outputs: ["git-patch", "mcp-stdio-tools", "error-remediation-plan"],
    plannedSlots: [
      {
        name: "shs-cli-runner",
        org: "superhypersource",
        purpose: "Single portable Go/Rust binary (<15 MB) wrapping CLI + local runner",
      },
    ],
  },
  {
    id: "security",
    order: 4,
    title: "Security, Verify & FinOps",
    shortTitle: "Armor & FinOps",
    subtitle: "Secret leak prevention, prompt firewall & cost guardrails",
    summary:
      "Acts as the Armor Engine gate before any build or release: catches leaked API keys, prompt injection patterns, runaway token costs, VRAM pressure, and cloud drift.",
    guardrail: "Fail CI on exposed secrets or policy violations; zero hardcoded keys.",
    outputs: ["security-report.json", "finops-budget", "compliance-evidence"],
    plannedSlots: [],
  },
  {
    id: "sandbox",
    order: 5,
    title: "Sandbox Testing",
    shortTitle: "Sandbox",
    subtitle: "Isolated containers, WebAPK & starter build harnesses",
    summary:
      "Tests merged prototypes and app templates inside reproducible DevContainers, Docker stacks, or Android WebView APK shells without polluting the host machine.",
    guardrail: "Ephemeral sandboxes with unit tests and clean build verification.",
    outputs: ["devcontainer.json", "docker-compose.yml", "test-apk-artifact"],
    plannedSlots: [],
  },
  {
    id: "release",
    order: 6,
    title: "Release & Storefront",
    shortTitle: "Release",
    subtitle: "Manifest registry, SHA-256 digests & launch hubs",
    summary:
      "Publishes signed release artifacts, updates the Git-backed CDN manifest feed, and distributes verified open-source apps through SuperHyperStore and Pages hubs.",
    guardrail: "SHA-256 checksum verification + SPDX license metadata on every manifest.",
    outputs: ["apps.json", "ALM-MANIFEST.json", "release-sha256"],
    plannedSlots: [],
  },
];

export const DUAL_ORG_EDGES: DualOrgEdge[] = [
  {
    from: "1nsharma-labs/slashgraph",
    to: "1nsharma-labs/hivemesh",
    label: "Feeds AST architecture graph to agent mesh",
    kind: "mcp",
  },
  {
    from: "1nsharma-labs/hivemesh",
    to: "1nsharma-labs/omnimcp",
    label: "Publishes tasks & memory across MCP hub",
    kind: "mcp",
  },
  {
    from: "1nsharma-labs/omnimcp",
    to: "superhypersource/super-cli",
    label: "Shared stdio MCP tool contract",
    kind: "mcp",
  },
  {
    from: "superhypersource/super-cli",
    to: "superhypersource/hypergit",
    label: "Executes clean-room Git & PR automation",
    kind: "runtime",
  },
  {
    from: "1nsharma-labs/secretarmor",
    to: "superhypersource/superhyperstore-registry",
    label: "Blocks leaked secrets before manifest merge",
    kind: "security",
  },
  {
    from: "1nsharma-labs/tokenarmor",
    to: "1nsharma-labs/vramarmor",
    label: "Balances cloud token spend & local VRAM",
    kind: "security",
  },
  {
    from: "1nsharma-labs/promptarmor",
    to: "1nsharma-labs/agenthub",
    label: "Guards agent prompts & imported workflows",
    kind: "security",
  },
  {
    from: "1nsharma-labs/devdaemon",
    to: "superhypersource/devstack-box",
    label: "Intercepts sandbox errors & suggests patches",
    kind: "runtime",
  },
  {
    from: "superhypersource/devstack-box",
    to: "superhypersource/superhyperstore-starter",
    label: "Provides reproducible local build env",
    kind: "runtime",
  },
  {
    from: "superhypersource/repostitch",
    to: "1nsharma-labs/stitchos-pocket",
    label: "Exports declarative multi-repo shell blueprints",
    kind: "manifest",
  },
  {
    from: "superhypersource/superhyperstore-registry",
    to: "superhypersource/superhyperstore",
    label: "Serves verified apps.json & sponsors.json",
    kind: "release",
  },
  {
    from: "superhypersource/repostitch-launch",
    to: "superhypersource/superhyperstore",
    label: "Links launch decks & storefront releases",
    kind: "release",
  },
];

const REPO_ROLE_MAP: Record<string, { stage: AlmStageId; role: string; isDomainBlock?: boolean }> = {
  // superhypersource
  "superhypersource/superhyperstore": { stage: "release", role: "Flagship Open-Source App Store" },
  "superhypersource/superhyperstore-registry": { stage: "release", role: "Git-Backed CDN Manifest Registry" },
  "superhypersource/superhyperstore-starter": { stage: "sandbox", role: "AI-to-APK Starter Template" },
  "superhypersource/superhyperstore-webapk-template": { stage: "sandbox", role: "WebView APK Deployment Template" },
  "superhypersource/repostitch": { stage: "discovery", role: "Browser Repo Composition Engine" },
  "superhypersource/repostitch-launch": { stage: "release", role: "Launch Hub & Press Broadside Deck" },
  "superhypersource/super-cli": { stage: "automation", role: "Flagship CLI + MCP Tool" },
  "superhypersource/hypergit": { stage: "automation", role: "Git Workbench, TUI & MCP Server" },
  "superhypersource/devstack-box": { stage: "sandbox", role: "Docker & DevContainer Generator" },
  "superhypersource/.github": { stage: "release", role: "Org Manifesto & Brand Assets" },

  // 1nsharma-labs — Discovery
  "1nsharma-labs/slashgraph": { stage: "discovery", role: "Codebase & AST Intelligence Graph" },
  "1nsharma-labs/browser-os": { stage: "discovery", role: "Autonomous Browser Intelligence Engine" },
  "1nsharma-labs/repostitch": { stage: "discovery", role: "RepoStitch Landing & Composition Mirror" },
  "1nsharma-labs/design.md": { stage: "discovery", role: "Agent Visual Identity Spec (DESIGN.md)" },
  "1nsharma-labs/stitch-sdk": { stage: "discovery", role: "Prompt-to-UI Extraction SDK" },
  "1nsharma-labs/stitch-skills": { stage: "discovery", role: "Stitch MCP Agent Skills Library" },
  "1nsharma-labs/stitchos-pocket": { stage: "discovery", role: "Declarative Multi-Repo Android Blueprint" },

  // 1nsharma-labs — Orchestration
  "1nsharma-labs/hivemesh": { stage: "orchestration", role: "Multi-Agent Mesh & Event Blackboard" },
  "1nsharma-labs/omnimcp": { stage: "orchestration", role: "Universal MCP Hub & Workspace" },
  "1nsharma-labs/agenthub": { stage: "orchestration", role: "AI Agent & Workflow Package Hub" },
  "1nsharma-labs/Universal-Engineering-OS": { stage: "orchestration", role: "UNIFORGE Polyglot Engineering OS" },
  "1nsharma-labs/python-sdk": { stage: "orchestration", role: "MCP Python Server/Client SDK" },
  "1nsharma-labs/pglite": { stage: "orchestration", role: "Embeddable Reactive Local Postgres" },

  // 1nsharma-labs — Automation
  "1nsharma-labs/devdaemon": { stage: "automation", role: "Terminal Error Interceptor & Self-Healer" },
  "1nsharma-labs/droidarmor": { stage: "automation", role: "Fast ADB Mobile Agent CLI (MCP)" },

  // 1nsharma-labs — Security & FinOps
  "1nsharma-labs/secretarmor": { stage: "security", role: "Zero-Trust Secret Leak Firewall" },
  "1nsharma-labs/promptarmor": { stage: "security", role: "Prompt Injection & Guardrail Firewall" },
  "1nsharma-labs/tokenarmor": { stage: "security", role: "AI Gateway & Token FinOps Firewall" },
  "1nsharma-labs/vramarmor": { stage: "security", role: "Local Model VRAM & GPU Optimizer" },
  "1nsharma-labs/compliguard": { stage: "security", role: "SOC 2 & ISO 27001 Evidence Engine" },
  "1nsharma-labs/driftarmor": { stage: "security", role: "Terraform Drift & Cost Firewall" },
  "1nsharma-labs/cloudprune": { stage: "security", role: "AWS & GCP Waste Killer" },
  "1nsharma-labs/kubeprune": { stage: "security", role: "Kubernetes Pod Waste Killer" },

  // 1nsharma-labs — Release / Portal
  "1nsharma-labs/1nsharma-labs.github.io": { stage: "release", role: "AEMY Intelligence Labs Root Portal" },
  "1nsharma-labs/1nsharma-labs": { stage: "release", role: "Interactive Engineering Universe" },
  "1nsharma-labs/.github": { stage: "release", role: "Org Profile & Governance Docs" },

  // 1nsharma-labs — Domain / India-First MCP Plugin Blocks
  "1nsharma-labs/bharat-gst-billing": { stage: "release", role: "GST Billing Plugin Block", isDomainBlock: true },
  "1nsharma-labs/Free-GST-Billing-Software": { stage: "release", role: "India GST Invoice Builder Block", isDomainBlock: true },
  "1nsharma-labs/upi-pg": { stage: "release", role: "UPI QR & Payment Link Block", isDomainBlock: true },
  "1nsharma-labs/upiqr": { stage: "release", role: "NPCI UPI QR Library (TS)", isDomainBlock: true },
  "1nsharma-labs/bharat-jugalbandi-ai": { stage: "orchestration", role: "Multilingual Voice/WhatsApp AI Block", isDomainBlock: true },
  "1nsharma-labs/Baileys": { stage: "orchestration", role: "WhatsApp Web Socket API Block", isDomainBlock: true },
};

export function classifyAlmRepo(
  org: AlmOrgLogin,
  name: string,
  description: string | null,
  topics: string[] = [],
): { stage: AlmStageId; roleLabel: string; isDomainBlock: boolean } {
  const fullName = `${org}/${name}`;
  const exact = REPO_ROLE_MAP[fullName];
  if (exact) {
    return {
      stage: exact.stage,
      roleLabel: exact.role,
      isDomainBlock: Boolean(exact.isDomainBlock),
    };
  }

  const haystack = `${name} ${description || ""} ${topics.join(" ")}`.toLowerCase();

  if (
    haystack.includes("gst") ||
    haystack.includes("upi") ||
    haystack.includes("whatsapp") ||
    haystack.includes("invoice")
  ) {
    return { stage: "release", roleLabel: "Domain Plugin Block", isDomainBlock: true };
  }
  if (
    haystack.includes("armor") ||
    haystack.includes("secret") ||
    haystack.includes("finops") ||
    haystack.includes("compliance") ||
    haystack.includes("prune") ||
    haystack.includes("firewall")
  ) {
    return { stage: "security", roleLabel: "Security & FinOps Module", isDomainBlock: false };
  }
  if (
    haystack.includes("docker") ||
    haystack.includes("sandbox") ||
    haystack.includes("devcontainer") ||
    haystack.includes("starter") ||
    haystack.includes("template")
  ) {
    return { stage: "sandbox", roleLabel: "Sandbox / Template Module", isDomainBlock: false };
  }
  if (
    haystack.includes("cli") ||
    haystack.includes("git") ||
    haystack.includes("daemon") ||
    haystack.includes("adb")
  ) {
    return { stage: "automation", roleLabel: "CLI & Automation Module", isDomainBlock: false };
  }
  if (
    haystack.includes("mcp") ||
    haystack.includes("mesh") ||
    haystack.includes("agent") ||
    haystack.includes("postgres")
  ) {
    return { stage: "orchestration", roleLabel: "Orchestration & MCP Module", isDomainBlock: false };
  }
  if (
    haystack.includes("graph") ||
    haystack.includes("browser") ||
    haystack.includes("stitch") ||
    haystack.includes("design")
  ) {
    return { stage: "discovery", roleLabel: "Discovery & Design Module", isDomainBlock: false };
  }
  return { stage: "release", roleLabel: "Ecosystem Repository", isDomainBlock: false };
}

export function buildSmartRouterConfig(ramTier: RamTierId): SmartRouterConfig {
  const profiles: Record<RamTierId, SmartRouterConfig["localSlm"] & { label: string; maxRamMb: number }> = {
    "4gb": {
      label: "4 GB RAM Ultra-Lite (CPU Only)",
      maxRamMb: 1200,
      engine: "llama.cpp (CPU AVX2)",
      modelId: "qwen2.5-0.5b-instruct-gguf",
      quantization: "Q4_K_M",
      estimatedDownloadMb: 420,
      contextWindow: 2048,
      threads: 2,
      endpoint: "http://127.0.0.1:8080/v1",
      useFor: ["regex-triage", "commit-summary", "manifest-validation"],
    },
    "8gb": {
      label: "8 GB RAM Balanced (Recommended Laptop Spec)",
      maxRamMb: 2600,
      engine: "llama.cpp (CPU AVX2 / Vulkan)",
      modelId: "qwen2.5-1.5b-instruct-gguf",
      quantization: "Q4_K_M",
      estimatedDownloadMb: 1120,
      contextWindow: 4096,
      threads: 4,
      endpoint: "http://127.0.0.1:8080/v1",
      useFor: ["log-triage", "commit-summary", "manifest-drafting", "simple-diff-review"],
    },
    "16gb": {
      label: "16 GB RAM Workstation (Local Power Mode)",
      maxRamMb: 6400,
      engine: "llama.cpp / Ollama",
      modelId: "qwen2.5-coder-7b-instruct-gguf",
      quantization: "Q4_K_M",
      estimatedDownloadMb: 4680,
      contextWindow: 8192,
      threads: 6,
      endpoint: "http://127.0.0.1:11434/v1",
      useFor: ["code-patch-drafting", "ast-review", "test-generation", "log-triage"],
    },
  };

  const selected = profiles[ramTier];
  const { label, maxRamMb, ...localSlm } = selected;

  return {
    schema: "superhyper.router/v1",
    profile: ramTier,
    hardwareLabel: label,
    maxRamBudgetMb: maxRamMb,
    mode: "local-first-hybrid",
    localSlm,
    cloudFallback: [
      {
        provider: "Google Gemini API",
        model: "gemini-2.5-flash",
        apiKeyEnv: "GEMINI_API_KEY",
        useFor: ["multi-repo-architecture", "complex-bug-root-cause"],
        maxCostPerRequestUsd: 0.02,
      },
      {
        provider: "Groq",
        model: "llama-3.3-70b-versatile",
        apiKeyEnv: "GROQ_API_KEY",
        useFor: ["fast-pr-review", "ci-failure-explanation"],
        maxCostPerRequestUsd: 0.01,
      },
      {
        provider: "OpenRouter",
        model: "openrouter/auto",
        apiKeyEnv: "OPENROUTER_API_KEY",
        useFor: ["overflow-fallback"],
        maxCostPerRequestUsd: 0.03,
      },
    ],
    guardrails: {
      secretScanner: "1nsharma-labs/secretarmor",
      promptFirewall: "1nsharma-labs/promptarmor",
      tokenBudgetFirewall: "1nsharma-labs/tokenarmor",
      vramOptimizer: "1nsharma-labs/vramarmor",
      requireEnvOnlyKeys: true,
    },
  };
}

export function buildAlmManifest(
  repos: AlmRepoRecord[],
  ramTier: RamTierId = "8gb",
  generatedAt: string = new Date().toISOString(),
): AlmManifest {
  const router = buildSmartRouterConfig(ramTier);
  return {
    schema: ALM_SCHEMA_VERSION,
    generatedAt,
    controlPlane: {
      name: "SuperHyperSource × 1nsharma Labs Autonomous ALM",
      mode: "local-first-zero-server-cost",
      organizations: [...ALM_ORGS],
      workflowFile: ".github/workflows/alm-loop.yml",
      agentInstructionsFile: "AGENT.md",
      discoveryScript: "scripts/discover-orgs.mjs",
    },
    stages: ALM_STAGES.map((stage) => ({
      id: stage.id,
      order: stage.order,
      title: stage.title,
      guardrail: stage.guardrail,
      outputs: stage.outputs,
      liveRepos: repos
        .filter((r) => !r.isDomainBlock && r.stage === stage.id)
        .map((r) => ({
          fullName: r.fullName,
          url: r.htmlUrl,
          language: r.language,
          role: r.roleLabel,
          stage: r.stage,
        })),
      plannedSlots: stage.plannedSlots.map((slot) => ({
        ...slot,
        status: "planned-or-private" as const,
      })),
    })),
    domainBlocks: repos
      .filter((r) => r.isDomainBlock)
      .map((r) => ({
        fullName: r.fullName,
        url: r.htmlUrl,
        language: r.language,
        description: r.description,
      })),
    connections: DUAL_ORG_EDGES,
    routerProfile: {
      profile: router.profile,
      maxRamBudgetMb: router.maxRamBudgetMb,
      localSlm: router.localSlm,
      guardrails: router.guardrails,
    },
  };
}

export function generateAgentMd(manifest: AlmManifest): string {
  const stageBlocks = manifest.stages
    .map((stage) => {
      const liveList =
        stage.liveRepos.length > 0
          ? stage.liveRepos.map((r) => `- \`${r.fullName}\` — ${r.role}`).join("\n")
          : "- *(no public repos mapped yet)*";
      const plannedList =
        stage.plannedSlots.length > 0
          ? "\nPlanned / unlisted slots:\n" +
            stage.plannedSlots
              .map((p) => `- \`${p.org}/${p.name}\` *(planned)* — ${p.purpose}`)
              .join("\n")
          : "";
      return `### ${stage.order}. ${stage.title}\n- **Guardrail:** ${stage.guardrail}\n- **Outputs:** ${stage.outputs.map((o) => `\`${o}\``).join(", ")}\n\n${liveList}${plannedList}`;
    })
    .join("\n\n");

  return `# AGENT.md — Shared Control Plane Instructions

> Applies across \`superhypersource\` and \`1nsharma-labs\` repositories.
> Schema: \`${manifest.schema}\` · Profile: \`${manifest.routerProfile.profile.toUpperCase()} RAM\`

## Operating Principles
1. **Local-first, low-resource:** Prefer CPU-friendly local checks and \`${manifest.routerProfile.localSlm.modelId}\` (${manifest.routerProfile.localSlm.quantization}) before calling cloud APIs.
2. **Zero hardcoded secrets:** Read API keys exclusively from environment variables (\`GEMINI_API_KEY\`, \`GROQ_API_KEY\`, \`OPENROUTER_API_KEY\`, \`GITHUB_TOKEN\`).
3. **PR-only autonomous edits:** Never push unverified autonomous changes directly to \`main\`. Open a PR and pass \`.github/workflows/alm-loop.yml\`.
4. **Honest verification:** Every release artifact and manifest update must include a real SHA-256 checksum and pass static/unit tests.

## 6-Stage Autonomous ALM Loop

${stageBlocks}

## Cross-Org Connections
${manifest.connections.map((c) => `- \`${c.from}\` → \`${c.to}\` (${c.label})`).join("\n")}

## Updating the Manifest
\`\`\`bash
node scripts/discover-orgs.mjs
# Writes fresh ./ALM-MANIFEST.json from GitHub API
\`\`\`
`;
}

export function generateDiscoveryScript(orgs: readonly string[] = ALM_ORGS): string {
  const orgListJson = JSON.stringify(orgs);
  return `#!/usr/bin/env node
// scripts/discover-orgs.mjs
// Zero-dependency dual-org GitHub scanner (runs on Windows 10, macOS, Linux — Node 18+).
// Usage:
//   node scripts/discover-orgs.mjs
// Optional (raises GitHub rate limit from 60/hr to 5000/hr):
//   GITHUB_TOKEN=ghp_... node scripts/discover-orgs.mjs

import { writeFile } from "node:fs/promises";

const ORGS = ${orgListJson};
const OUTPUT_FILE = process.env.ALM_OUTPUT || "ALM-MANIFEST.json";

const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "superhyper-alm-discovery/1.0",
};
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = \`Bearer \${process.env.GITHUB_TOKEN}\`;
}

function classifyStage(fullName, desc = "", topics = []) {
  const text = \`\${fullName} \${desc || ""} \${topics.join(" ")}\`.toLowerCase();
  if (/secretarmor|promptarmor|tokenarmor|vramarmor|compliguard|driftarmor|cloudprune|kubeprune|firewall/.test(text)) {
    return "security";
  }
  if (/devstack|starter|webapk|devcontainer|docker|sandbox/.test(text)) {
    return "sandbox";
  }
  if (/super-cli|hypergit|devdaemon|droidarmor|\\bcli\\b|\\badb\\b/.test(text)) {
    return "automation";
  }
  if (/hivemesh|omnimcp|agenthub|uniforge|universal-engineering|python-sdk|pglite|mcp/.test(text)) {
    return "orchestration";
  }
  if (/slashgraph|browser-os|repostitch|design\\.md|stitch/.test(text)) {
    return "discovery";
  }
  return "release";
}

async function fetchRepos(org) {
  const res = await fetch(\`https://api.github.com/orgs/\${org}/repos?per_page=100&sort=updated\`, { headers });
  if (res.status === 404) {
    const userRes = await fetch(\`https://api.github.com/users/\${org}/repos?per_page=100&sort=updated\`, { headers });
    if (!userRes.ok) throw new Error(\`HTTP \${userRes.status} for \${org}\`);
    return userRes.json();
  }
  if (!res.ok) throw new Error(\`HTTP \${res.status} for \${org}\`);
  return res.json();
}

const discovered = [];
for (const org of ORGS) {
  const repos = await fetchRepos(org);
  for (const r of repos) {
    if (r.archived) continue;
    const fullName = \`\${org}/\${r.name}\`;
    discovered.push({
      org,
      name: r.name,
      fullName,
      url: r.html_url,
      description: r.description || null,
      language: r.language || null,
      stars: r.stargazers_count || 0,
      defaultBranch: r.default_branch || "main",
      pushedAt: r.pushed_at || null,
      stage: classifyStage(fullName, r.description, r.topics || []),
    });
  }
  console.log(\`Scanned \${org}: \${repos.filter((r) => !r.archived).length} active repos\`);
}

const manifest = {
  schema: "${ALM_SCHEMA_VERSION}",
  generatedAt: new Date().toISOString(),
  organizations: ORGS,
  totalRepos: discovered.length,
  repos: discovered,
};

await writeFile(OUTPUT_FILE, JSON.stringify(manifest, null, 2) + "\\n", "utf8");
console.log(\`Wrote \${OUTPUT_FILE} (\${discovered.length} repos)\`);
`;
}

export const ALM_LOOP_WORKFLOW_YAML = `name: Autonomous ALM Loop (SuperHyperSource × 1nsharma-labs)

# Save at: .github/workflows/alm-loop.yml
# Purpose: PR guardrail -> static secret/risk scan -> build & test -> manifest verification.
# Zero external paid servers required; runs on free GitHub Actions ubuntu-latest runners.

on:
  pull_request:
    branches: ["main"]
  push:
    branches: ["main"]
  schedule:
    # Weekly manifest & hygiene check (Mondays 03:00 UTC)
    - cron: "0 3 * * 1"
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: alm-loop-\${{ github.workflow }}-\${{ github.ref }}
  cancel-in-progress: true

jobs:
  armor-scan:
    name: 1. Static Armor Scan (Secrets & Risky Patterns)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Scan for common leaked secret patterns
        shell: bash
        run: |
          set -euo pipefail
          # Lightweight zero-install regex guardrail (pair with secretarmor locally)
          PATTERN='(AIza[0-9A-Za-z\\-_]{35}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{36}|AKIA[0-9A-Z]{16})'
          if grep -rnEI --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=.next --exclude="*.md" --exclude="*.example" "$PATTERN" .; then
            echo "::error::Potential secret detected. Remove credentials and use GitHub Secrets / env vars."
            exit 1
          fi
          echo "Armor secret regex check passed."

      - name: Validate ALM-MANIFEST.json if present
        shell: bash
        run: |
          if [ -f "ALM-MANIFEST.json" ]; then
            node -e '
              const fs = require("fs");
              const m = JSON.parse(fs.readFileSync("ALM-MANIFEST.json", "utf8"));
              if (m.schema !== "superhyper.alm/v1") {
                throw new Error("Expected schema superhyper.alm/v1");
              }
              console.log("Valid ALM-MANIFEST.json:", m.schema);
            '
          else
            echo "No ALM-MANIFEST.json in repo root (optional)."
          fi

  verify-build:
    name: 2. Sandbox Verify (Install, Lint, Test & Build)
    needs: armor-scan
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Run Node project checks when package.json exists
        shell: bash
        run: |
          if [ -f "package.json" ]; then
            if [ -f "package-lock.json" ]; then
              npm ci
            else
              npm install
            fi
            npm run lint --if-present
            npm test --if-present
            npm run build --if-present
          else
            echo "No package.json found; skipping Node build."
          fi

  refresh-manifest:
    name: 3. Dry-Run Dual-Org Discovery Snapshot
    needs: verify-build
    if: github.event_name == 'schedule' || github.event_name == 'workflow_dispatch'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Generate ALM-MANIFEST.json artifact
        env:
          ALM_OUTPUT: alm-manifest-snapshot.json
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}
        run: |
          if [ -f "scripts/discover-orgs.mjs" ]; then
            node scripts/discover-orgs.mjs
          else
            echo "Add scripts/discover-orgs.mjs from SuperHyperStore /alm to enable auto-discovery."
            echo '{"schema":"superhyper.alm/v1","note":"missing discovery script"}' > alm-manifest-snapshot.json
          fi

      - uses: actions/upload-artifact@v4
        with:
          name: alm-manifest-snapshot
          path: alm-manifest-snapshot.json
          retention-days: 14
`;

export function summarizeAlmControlPlane(repos: AlmRepoRecord[]): {
  totalLiveRepos: number;
  superhyperRepos: number;
  nsharmaRepos: number;
  domainBlocks: number;
  totalPlannedSlots: number;
  coveredStages: number;
} {
  const superhyperRepos = repos.filter((r) => r.org === "superhypersource").length;
  const nsharmaRepos = repos.filter((r) => r.org === "1nsharma-labs").length;
  const domainBlocks = repos.filter((r) => r.isDomainBlock).length;
  const totalPlannedSlots = ALM_STAGES.reduce((sum, s) => sum + s.plannedSlots.length, 0);
  const coveredSet = new Set(repos.filter((r) => !r.isDomainBlock).map((r) => r.stage));
  return {
    totalLiveRepos: repos.length,
    superhyperRepos,
    nsharmaRepos,
    domainBlocks,
    totalPlannedSlots,
    coveredStages: coveredSet.size,
  };
}
