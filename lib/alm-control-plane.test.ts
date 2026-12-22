import test from "node:test";
import assert from "node:assert/strict";
import {
  ALM_LOOP_WORKFLOW_YAML,
  ALM_ORGS,
  ALM_SCHEMA_VERSION,
  ALM_STAGES,
  buildAlmManifest,
  buildSmartRouterConfig,
  classifyAlmRepo,
  generateAgentMd,
  generateDiscoveryScript,
  summarizeAlmControlPlane,
  type AlmRepoRecord,
} from "./alm-control-plane";

function makeRepo(overrides: Partial<AlmRepoRecord>): AlmRepoRecord {
  const org = overrides.org ?? "superhypersource";
  const name = overrides.name ?? "sample-repo";
  return {
    org,
    name,
    fullName: `${org}/${name}`,
    description: "Sample repo",
    htmlUrl: `https://github.com/${org}/${name}`,
    homepage: null,
    language: "TypeScript",
    license: "MIT",
    stars: 0,
    forks: 0,
    defaultBranch: "main",
    pushedAt: "2026-12-20T00:00:00Z",
    topics: [],
    archived: false,
    isFork: false,
    stage: "release",
    isDomainBlock: false,
    roleLabel: "Sample Role",
    ...overrides,
  };
}

test("classifyAlmRepo assigns known repos accurately across both orgs", () => {
  const sec = classifyAlmRepo("1nsharma-labs", "secretarmor", null, []);
  assert.equal(sec.stage, "security");
  assert.equal(sec.isDomainBlock, false);

  const orch = classifyAlmRepo("1nsharma-labs", "hivemesh", null, []);
  assert.equal(orch.stage, "orchestration");

  const cli = classifyAlmRepo("superhypersource", "hypergit", null, []);
  assert.equal(cli.stage, "automation");

  const gst = classifyAlmRepo("1nsharma-labs", "bharat-gst-billing", null, []);
  assert.equal(gst.isDomainBlock, true);
});

test("classifyAlmRepo falls back cleanly on unknown repos via keywords", () => {
  const fw = classifyAlmRepo("1nsharma-labs", "new-firewall-tool", "Zero-trust secret scanner", []);
  assert.equal(fw.stage, "security");

  const sandbox = classifyAlmRepo("superhypersource", "mini-container", "Docker devcontainer stack", []);
  assert.equal(sandbox.stage, "sandbox");
});

test("buildAlmManifest produces valid superhyper.alm/v1 schema with planned slots intact", () => {
  const repos = [
    makeRepo({ org: "superhypersource", name: "superhyperstore", stage: "release" }),
    makeRepo({ org: "1nsharma-labs", name: "hivemesh", stage: "orchestration" }),
    makeRepo({ org: "1nsharma-labs", name: "secretarmor", stage: "security" }),
    makeRepo({ org: "1nsharma-labs", name: "upi-pg", stage: "release", isDomainBlock: true }),
  ];

  const manifest = buildAlmManifest(repos, "8gb", "2026-12-22T00:00:00Z");
  assert.equal(manifest.schema, ALM_SCHEMA_VERSION);
  assert.deepEqual(manifest.controlPlane.organizations, [...ALM_ORGS]);
  assert.equal(manifest.stages.length, ALM_STAGES.length);
  assert.equal(manifest.domainBlocks.length, 1);
  assert.equal(manifest.domainBlocks[0].fullName, "1nsharma-labs/upi-pg");

  const discovery = manifest.stages.find((s) => s.id === "discovery");
  assert.ok(discovery);
  assert.ok(discovery.plannedSlots.some((p) => p.name === "github-viral-repo-engine"));
});

test("buildSmartRouterConfig scales local SLM and RAM budget across tiers with env-only keys", () => {
  const r4 = buildSmartRouterConfig("4gb");
  const r8 = buildSmartRouterConfig("8gb");
  const r16 = buildSmartRouterConfig("16gb");

  assert.ok(r4.maxRamBudgetMb < r8.maxRamBudgetMb);
  assert.ok(r8.maxRamBudgetMb < r16.maxRamBudgetMb);
  assert.equal(r8.guardrails.requireEnvOnlyKeys, true);
  assert.ok(r8.cloudFallback.every((c) => /^[A-Z_]+$/.test(c.apiKeyEnv)));
});

test("generateAgentMd, discovery script, and workflow YAML include required control plane contracts", () => {
  const manifest = buildAlmManifest(
    [makeRepo({ org: "superhypersource", name: "super-cli", stage: "automation" })],
    "8gb",
    "2026-12-22T00:00:00Z",
  );
  const md = generateAgentMd(manifest);
  assert.match(md, /superhyper\.alm\/v1/);
  assert.match(md, /superhypersource\/super-cli/);
  assert.match(md, /ALM-MANIFEST\.json/);

  const script = generateDiscoveryScript(ALM_ORGS);
  assert.match(script, /superhypersource/);
  assert.match(script, /1nsharma-labs/);
  assert.match(script, /ALM-MANIFEST\.json/);

  assert.match(ALM_LOOP_WORKFLOW_YAML, /armor-scan:/);
  assert.match(ALM_LOOP_WORKFLOW_YAML, /verify-build:/);
  assert.match(ALM_LOOP_WORKFLOW_YAML, /secrets\.GITHUB_TOKEN/);
});

test("summarizeAlmControlPlane counts org splits, domain blocks, and stage coverage", () => {
  const repos = [
    makeRepo({ org: "superhypersource", name: "superhyperstore", stage: "release" }),
    makeRepo({ org: "superhypersource", name: "devstack-box", stage: "sandbox" }),
    makeRepo({ org: "1nsharma-labs", name: "secretarmor", stage: "security" }),
    makeRepo({ org: "1nsharma-labs", name: "upiqr", stage: "release", isDomainBlock: true }),
  ];
  const summary = summarizeAlmControlPlane(repos);
  assert.equal(summary.totalLiveRepos, 4);
  assert.equal(summary.superhyperRepos, 2);
  assert.equal(summary.nsharmaRepos, 2);
  assert.equal(summary.domainBlocks, 1);
  assert.equal(summary.coveredStages, 3);
  assert.equal(summary.totalPlannedSlots, 2);
});
