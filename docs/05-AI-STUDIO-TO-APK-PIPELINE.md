# 05 — AI Studio to APK CI Pipeline

| Field | Value |
| --- | --- |
| Document ID | SHS-DOC-05 |
| Template Repo | `superhypersource/superhyperstore-starter` |

## 1. Supported Build Tracks

1. **Track A — Native Android (`build-native-apk.yml`):** Accepts Google AI Studio `Android` exports (`gradlew`, `app/`), validates `superhyper.json` against the Git tag, scans `app/src` for hardcoded keys, enforces `max_apk_mb`, signs the release APK via `RELEASE_KEYSTORE_BASE64`, writes `.sha256`, and creates a GitHub Release.
2. **Track B — Capacitor 9 Web (`build-capacitor-apk.yml`):** Uses **Node.js 24** and **Temurin Java 21** (required for Capacitor 9 / `@capacitor/core 9.x`) to run `npm ci && npm run build && npx cap sync android` and assemble a signed release APK.
3. **Track C — Universal Auto-Converter (`universal-convert-apk.yml`):** Maps `.exe`/`.msi` (`wine-box64`), `.dmg`/`.app` (`darling-arm64`), `.ipa` (`touchhle-compat`), `.AppImage` (`proot-linux`), and `.zip`/`.html` (`webview-only`) into ready-to-submit `superhyper.json` manifests with SHA-256 digests.
