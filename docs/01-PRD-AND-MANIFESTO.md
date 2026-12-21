# 01 — Product Requirements Document (PRD) & Manifesto

| Field | Value |
| --- | --- |
| Document ID | SHS-DOC-01 |
| Version | 1.0.0 |
| Status | Active (Phase 1–2 Implemented) |
| Steward | Aemy Intelligence Labs (`superhypersource`) |
| Upstream Base | `komi-store/komi-store` (v1.9.4, Apache-2.0) |

## 1. Anti-Bloat, Pro-Intelligence Manifesto

1. **No Vibe-Code Slop:** Thin API wrappers, unmaintained clones, and repositories with hardcoded API keys are blocked by automated Anti-Slop quality gates (`score >= 60`) before reaching discovery feeds.
2. **Offline & Zero-Token First:** Prefer deterministic local logic first. When language reasoning is required, route to a shared on-device Small Language Model (`local-slm` via PRoot / LiteRT / ONNX / GGUF) rather than duplicating gigabyte weights across apps.
3. **Composable Systems Over Monoliths:** Apps declare `connectors.accepts_input`, `connectors.outputs`, and `android_actions` in `superhyper.json` so tools chain together cleanly.
4. **Direct Builder Economics:** Zero platform commission on developer tips. Creators receive 100% of user tips via direct `upi://pay` intents while ethical `sponsors.json` slots fund open infrastructure without user tracking.

## 2. Target Personas

- **Budget Android User (2–4 GB RAM):** Needs `LiteMode` RAM/APK size filtering, natural-language & Hinglish search (`HyperSearch`), and clear permission reasons.
- **Solo AI Builder / Student:** Builds web or Android apps in Google AI Studio and ships signed APKs via `superhyperstore-starter` GitHub Actions with zero local Android Studio setup.
- **FOSS Maintainer & Power User:** Publishes to GitHub/Codeberg/Forgejo, verifies SHA-256 digests and signing keys, and launches non-Android tools inside `RuntimeHostActivity`.

## 3. Scope vs Explicit Non-Goals

- **In Scope:** Komi Store KMP fork, GitHub Pages CDN (`apps.json` + `sponsors.json`), `superhyper.json` (v0.2 / v1.0), Anti-Slop scorer, Capacitor 9 + Native Android starter workflows, Universal Auto-Converter (`wine-box64`, `darling-arm64`, `touchhle-compat`, `proot-linux`, `webview-only`), and 0% UPI tipping.
- **Non-Goals:** No custodial payment processing or wallets, no self-hosted binary mirroring farm (upstream Releases remain source of truth), no VirusTotal Public API commercial integration, and no bypassing Android OS verification/security prompts.
