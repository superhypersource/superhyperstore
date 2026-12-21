# 10 — 3-Phase Roadmap & Operational Runbook

| Field | Value |
| --- | --- |
| Document ID | SHS-DOC-10 |

## 1. Three-Phase Rollout

- **Phase 1 (Zero-Server Launch — Live):** Komi Store KMP fork, GitHub Pages CDN (`apps.json` + `sponsors.json`), `gitStream` PR auto-merge, Anti-Slop gate, AI Studio + Capacitor 9 starter workflows, and `RuntimeHostActivity` v1 (`WEBVIEW_LOCALHOST`).
- **Phase 2 (Universal Converter & Search):** Multi-OS Universal Auto-Converter (`wine-box64`, `darling-arm64`, `touchhle-compat`, `proot-linux`), pluggable runtime plugin installers, and optional Ktor 3 + Meilisearch `LiteMode` / `HyperSearch` index (`schema/meilisearch-index-settings.json`).
- **Phase 3 (Local SLM Hub & MCP):** Shared `runtime-proot-slm` IPC service, encrypted BYOK vault, and `connectors.mcp_tools` cross-app orchestration.

## 2. Operational Runbook

- **Validate & Build Registry Locally:**
  ```bash
  node scripts/test-registry.mjs
  node scripts/build-index.mjs --check
  node scripts/build-index.mjs
  ```
- **Verify KMP Client (JDK 21+ & Android SDK):**
  ```bash
  ./gradlew spotlessApply
  ./gradlew compileKotlinJvm compileAndroidMain :androidApp:compileDebugKotlin jvmTest detekt :konsist-test:test
  ```
- **Rollback:** Revert the offending `apps/<package_id>.json` commit on `superhyperstore-registry` `main`; GitHub Pages automatically republishes the prior clean `dist/apps.json`.
