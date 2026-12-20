<div align="center">
  <img src="media-resources/app_icon.png" width="140" alt="SuperHyperStore icon" />

# SuperHyperStore

**Open-source AI & App Store for Android — fork of [Komi Store](https://github.com/komi-store/komi-store) with a zero-server GitHub CDN Registry, `gitStream` PR auto-merge, ethical self-hosted sponsors, and a pluggable Universal Runtime Bridge.**

[![Releases](https://img.shields.io/github/v/release/superhypersource/superhyperstore?label=APK%20Release&color=10B981)](https://github.com/superhypersource/superhyperstore/releases)
[![Live Demo](https://img.shields.io/badge/Live%20Launch%20Demo-GitHub%20Pages-22D3EE)](https://superhypersource.github.io/superhyperstore-registry/)
[![License](https://img.shields.io/badge/License-Apache--2.0-8B5CF6)](LICENSE)

</div>

---

## Why SuperHyperStore?

| Capability | Play Store | Komi Store | SuperHyperStore |
| --- | --- | --- | --- |
| **Catalog Backend** | Proprietary servers | Ktor + Postgres + Meilisearch | **Zero-server GitHub Pages CDN** (`apps.json`) |
| **App Submission Gate** | Manual review | Direct GitHub discovery | **`gitStream` `.cm` + CI Secret & Size Gate** |
| **AI Studio to APK** | Manual local SDK | N/A | **1-Click Starter Template** (Native Kotlin & Capacitor) |
| **Non-Android Runtimes** | Native only | Native installers | **Pluggable `RuntimeHostActivity`** (WebView + PRoot/SLM + Wine hooks) |
| **Ads & Monetization** | 15–30% fee + trackers | Sponsor links | **Zero-tracking `sponsors.json` (`AdProvider`) + 0% UPI tipping** |

---

## Ecosystem Repositories (`superhypersource`)

1. **[superhyperstore](https://github.com/superhypersource/superhyperstore)** *(this repo)* — Kotlin Multiplatform / Compose Multiplatform store client (`app.superhyperstore.android`).
2. **[superhyperstore-registry](https://github.com/superhypersource/superhyperstore-registry)** — Git-backed `superhyper.json` v0.2 app registry, `.cm/gitstream.cm` auto-merge rules, `sponsors.json`, and GitHub Pages CDN (`apps.json` & `sponsors.json`).
3. **[superhyperstore-starter](https://github.com/superhypersource/superhyperstore-starter)** — Developer GitHub Template for shipping **Google AI Studio (`Android`)** and **Capacitor** apps directly to GitHub Releases.

---

## Live Endpoints & Demo

- **Launch Demo & Storefront:** https://superhypersource.github.io/superhyperstore-registry/
- **Live Apps Catalog JSON:** https://superhypersource.github.io/superhyperstore-registry/apps.json
- **Live Sponsors JSON Feed:** https://superhypersource.github.io/superhyperstore-registry/sponsors.json
- **Download Latest APK:** [GitHub Releases](https://github.com/superhypersource/superhyperstore/releases)

---

## Architecture Highlights

- **Universal Runtime Bridge:** [`AppArtifactType.kt`](core/domain/src/commonMain/kotlin/zed/rainxch/core/domain/superhyper/AppArtifactType.kt) & [`RuntimeHostActivity.kt`](androidApp/src/main/kotlin/zed/rainxch/githubstore/runtime/RuntimeHostActivity.kt) route `.apk`, `.html/.zip`, `.wasm`, `.py/.gguf/.onnx`, and `.exe` artifacts through pluggable `RuntimeAdapter` modules.
- **Zero-Server Catalog & Ethical Ads:** [`CdnSuperHyperRegistryRepository.kt`](core/data/src/commonMain/kotlin/zed/rainxch/core/data/superhyper/CdnSuperHyperRegistryRepository.kt) implements both `SuperHyperRegistryRepository` and `AdProvider`, rendering full-width `SponsorBannerCard` slots in [`HomeRoot.kt`](feature/home/presentation/src/commonMain/kotlin/zed/rainxch/home/presentation/HomeRoot.kt).
- **Automated Quality Gate:** `superhyperstore-registry` validates every PR against [`superhyper.schema.json`](https://github.com/superhypersource/superhyperstore-registry/blob/main/schema/superhyper.schema.json) before `gitStream` auto-merges clean submissions.

---

## Build Locally

```bash
./gradlew :androidApp:assembleDebug     # Android APK (JDK 21+ & Android SDK)
./gradlew :composeApp:run               # Desktop app
./gradlew :konsist-test:test            # Architecture rules
```

## Upstream Attribution & License

Built on [komi-store/komi-store](https://github.com/komi-store/komi-store) under the **Apache License 2.0** ([`LICENSE`](LICENSE)).
