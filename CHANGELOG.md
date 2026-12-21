# Changelog

All notable changes to SuperHyperStore are recorded here.

## [1.9.4-shs.2] - 2026-12-21

### Added
- Production documentation suite (`docs/01-PRD-AND-MANIFESTO.md` through `docs/10-ROADMAP-AND-RUNBOOK.md`), `NOTICE`, and `CHANGELOG.md`.
- Universal Auto-Converter runtime tracks (`darling-arm64` for `.dmg`/`.app` and `touchhle-compat` for `.ipa`) in `AppArtifactType.kt` and `RuntimeHostActivity.kt`.
- Pure-domain `buildUpiPaymentUri` and v1.0 metadata mapping (`sourcePlatform`, `qualityScore`, `tokenBadge`, `ramTier`, `hyperKeywords`) in `SuperHyperRegistryModels.kt` and `CdnSuperHyperRegistryRepository.kt`.
- Interactive multi-page storefront, mobile demo suite (Home, App Detail, Hybrid OS Runtimes, Updates, 0% UPI Tipping, Search, Universal Converter), Anti-Slop gate (`anti-slop-gate.mjs` / `anti_slop_score.py`), and Meilisearch settings in `superhyperstore-registry`.
- Capacitor 9 (Node 24 + Java 21) and Universal Auto-Converter workflows in `superhyperstore-starter`.

## [1.9.4-shs.1] - 2026-12-21

### Added
- Initial Komi Store v1.9.4 Kotlin Multiplatform fork under `superhypersource`.
- Zero-server GitHub Pages CDN registry (`apps.json` + `sponsors.json`) and `gitStream` PR auto-merge.
