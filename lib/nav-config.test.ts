import test from "node:test";
import assert from "node:assert/strict";
import {
  APP_ROUTES,
  countActiveStoreFilters,
  getMobileRoutes,
  getSidebarRoutes,
  resolveCommandDestination,
} from "./nav-config";

test("APP_ROUTES has zero duplicate hrefs or labels", () => {
  const hrefs = APP_ROUTES.map((r) => r.href);
  const labels = APP_ROUTES.map((r) => r.label);
  assert.equal(new Set(hrefs).size, hrefs.length);
  assert.equal(new Set(labels).size, labels.length);
});

test("mobile bar keeps 5 clean routes and sidebar excludes login clutter", () => {
  const mobile = getMobileRoutes();
  assert.equal(mobile.length, 5);
  assert.deepEqual(
    mobile.map((r) => r.href),
    ["/", "/trending", "/org", "/deploy", "/you"],
  );

  const sidebar = getSidebarRoutes();
  assert.ok(!sidebar.some((r) => r.href === "/login"));
  assert.ok(sidebar.some((r) => r.href === "/alm"));
  assert.ok(sidebar.some((r) => r.href === "/deploy"));
});

test("countActiveStoreFilters counts non-default filters accurately", () => {
  assert.equal(
    countActiveStoreFilters({ platform: "All", category: "All", maxRamMb: 0 }),
    0,
  );
  assert.equal(
    countActiveStoreFilters({ platform: "Android", category: "All", maxRamMb: 0 }),
    1,
  );
  assert.equal(
    countActiveStoreFilters({ platform: "Linux", category: "Ai", maxRamMb: 4096 }),
    3,
  );
});

test("resolveCommandDestination handles route aliases, owner/repo, URLs, and searches", () => {
  assert.equal(resolveCommandDestination("alm"), "/alm");
  assert.equal(resolveCommandDestination("/deploy"), "/deploy");
  assert.equal(resolveCommandDestination("Trending"), "/trending");
  assert.equal(
    resolveCommandDestination("superhypersource/superhyperstore"),
    "/apps/superhypersource/superhyperstore",
  );
  assert.equal(
    resolveCommandDestination("https://github.com/1nsharma-labs/hivemesh"),
    "/apps/1nsharma-labs/hivemesh",
  );
  assert.equal(resolveCommandDestination("offline pdf"), "/search?q=offline%20pdf");
  assert.equal(resolveCommandDestination(""), "/search");
});
