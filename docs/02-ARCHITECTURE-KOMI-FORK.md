# 02 — Architecture & Komi Store Fork Blueprint

| Field | Value |
| --- | --- |
| Document ID | SHS-DOC-02 |
| Upstream Repository | `https://github.com/komi-store/komi-store` (Apache-2.0) |
| Legacy Archived Org | `https://github.com/OpenHub-Store` (archived July 3, 2026 — do not fork) |

## 1. Module & Repository Topology

- **`superhyperstore` (KMP + Compose Multiplatform Client):**
  - `core/domain/.../superhyper/AppArtifactType.kt`: `AppArtifactType`, `RuntimeTrack`, `SurfaceMode`, `RuntimeAdapter`, and `RuntimeRouter`.
  - `core/domain/.../superhyper/SuperHyperRegistryModels.kt`: Manifest domain models, `AdProvider`, `SuperHyperRegistryRepository`, and `buildUpiPaymentUri`.
  - `core/data/.../superhyper/CdnSuperHyperRegistryRepository.kt`: Ktor client reading `apps.json` and `sponsors.json` from `superhyperstore-registry`.
  - `androidApp/.../runtime/RuntimeHostActivity.kt`: Android runtime host with hardened `WebView` + `SuperHyperBridge` JS interface and pluggable runtime surface routing.
- **`superhyperstore-registry` (Zero-Server CDN & Web Storefront):**
  - `apps/*.json`: Verified `superhyper.json` manifests (v0.2 and v1.0).
  - `scripts/build-index.mjs` + `scripts/anti-slop-gate.mjs`: Validates schemas, enforces Anti-Slop gate (`>= 60`), and builds static `dist/apps.json` and `dist/sponsors.json`.
  - `.cm/gitstream.cm`: Auto-labels and auto-merges clean app PRs while gating infra/sponsor edits to maintainers.
  - `web/`: Obsidian Dark Mode landing page, Universal Converter (`converter.html`), and 7-screen mobile store demo (`web/demo/`).
- **`superhyperstore-starter` (Developer Build Pipeline):**
  - Pure Gradle native Android CI, Capacitor 9 (Node 24 + Java 21) CI, and Universal Auto-Converter CI.
