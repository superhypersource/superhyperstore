import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildOrgRepoOverview,
  ECOSYSTEM_EDGES,
  filterOrgRepos,
  getConnectedEdgesForRepo,
  KNOWN_REPO_BLUEPRINTS,
  normalizeOrgRelease,
  sortOrgRepos,
  summarizeOrgEcosystem,
} from "./org-ecosystem";

describe("org-ecosystem", () => {
  it("normalizes GitHub releases and assets with version scheme metadata", () => {
    const rel = normalizeOrgRelease({
      tag_name: "v1.9.4-shs.1",
      name: "SuperHyperStore v1.9.4-shs.1",
      prerelease: false,
      published_at: "2026-12-20T20:30:12Z",
      html_url: "https://github.com/superhypersource/superhyperstore/releases/tag/v1.9.4-shs.1",
      assets: [
        {
          name: "superhyperstore-android-preview.apk",
          size: 72992797,
          download_count: 2,
          browser_download_url: "https://example.com/app.apk",
          digest: "sha256:abc123",
        },
      ],
    });

    assert.equal(rel.tagName, "v1.9.4-shs.1");
    assert.equal(rel.assets.length, 1);
    assert.equal(rel.assets[0].downloadCount, 2);
    assert.equal(rel.assets[0].digest, "sha256:abc123");
    assert.equal(rel.versionNormalized, "1.9.4-shs.1");
    assert.ok(rel.versionScheme.length > 0);
  });

  it("summarizes repos, releases, assets, downloads, and live sites accurately", () => {
    const store = buildOrgRepoOverview({
      name: "superhyperstore",
      homepage: "https://github.com/superhypersource/superhyperstore",
      license: { spdx_id: "Apache-2.0" },
      releases: [
        normalizeOrgRelease({
          tag_name: "v1.9.4-shs.1",
          assets: [
            { name: "a.apk", size: 100, download_count: 2, browser_download_url: "https://x/a.apk" },
            { name: "a.sha256", size: 10, download_count: 3, browser_download_url: "https://x/a.sha256" },
          ],
        }),
      ],
      tags: ["v1.9.4-shs.1"],
    });
    const registry = buildOrgRepoOverview({
      name: "superhyperstore-registry",
      license: { spdx_id: "MIT" },
      releases: [],
      tags: [],
    });
    const dotGithub = buildOrgRepoOverview({
      name: ".github",
      license: { spdx_id: "NOASSERTION" },
      releases: [],
      tags: [],
    });

    assert.equal(dotGithub.license, null);
    assert.equal(store.license, "Apache-2.0");
    assert.equal(registry.homepage, "https://superhypersource.github.io/superhyperstore-registry/");

    const summary = summarizeOrgEcosystem([store, registry, dotGithub]);
    assert.equal(summary.totalRepos, 3);
    assert.equal(summary.totalReleases, 1);
    assert.equal(summary.totalAssets, 2);
    assert.equal(summary.totalDownloads, 5);
    assert.equal(summary.reposWithReleases, 1);
    assert.equal(summary.liveSites, 2);
  });

  it("sorts and filters repos by category, query, and release availability", () => {
    const repos = sortOrgRepos([
      buildOrgRepoOverview({ name: ".github" }),
      buildOrgRepoOverview({ name: "hypergit" }),
      buildOrgRepoOverview({
        name: "repostitch",
        releases: [normalizeOrgRelease({ tag_name: "v1.0.0" })],
      }),
      buildOrgRepoOverview({
        name: "superhyperstore",
        releases: [normalizeOrgRelease({ tag_name: "v1.9.4-shs.1" })],
      }),
    ]);

    assert.equal(repos[0].name, "superhyperstore");
    assert.equal(repos[1].name, "repostitch");
    assert.equal(repos[3].name, ".github");

    const withReleases = filterOrgRepos(repos, {
      category: "All",
      query: "",
      onlyWithReleases: true,
    });
    assert.deepEqual(
      withReleases.map((r) => r.name),
      ["superhyperstore", "repostitch"],
    );

    const searchTools = filterOrgRepos(repos, {
      category: "Developer Tools",
      query: "mcp",
      onlyWithReleases: false,
    });
    assert.deepEqual(searchTools.map((r) => r.name), ["hypergit"]);
  });

  it("connects every known repository in the ecosystem graph", () => {
    const repoNames = Object.keys(KNOWN_REPO_BLUEPRINTS);
    assert.equal(repoNames.length, 10);
    for (const name of repoNames) {
      const { incoming, outgoing } = getConnectedEdgesForRepo(name, ECOSYSTEM_EDGES);
      assert.ok(
        incoming.length + outgoing.length >= 1,
        `Expected ${name} to be connected in ECOSYSTEM_EDGES`,
      );
    }
  });
});
