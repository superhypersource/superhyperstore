# SuperHyperStore (Web)

Open-source app and AI module store built with **Next.js 15 (App Router)**, **React 19**, and **Tailwind CSS v4** — rewritten from the original Kotlin Multiplatform / Compose Multiplatform `superhypersource/superhyperstore` repository.

## Ported Features

- **Explore & Zero-Server CDN Registry (`/`)** — Live catalog from `https://superhypersource.github.io/superhyperstore-registry/apps.json` with RAM-tier filtering, zero-tracking `sponsors.json` banners, and the Komi Store open-source app feed with platform and category filtering.
- **Top Charts (`/charts`)** — Ranked open-source releases sorted by stars, downloads, or recent updates across platforms.
- **Multi-Forge Search & URL Parser (`/search`)** — Search GitHub, Codeberg, and custom Forgejo instances, or paste a direct repository URL to jump straight to its app page.
- **App Details (`/apps/[owner]/[repo]`)** — README markdown rendering, release notes and assets with automatic platform detection (`assetPlatformOf` / `isAndroidApk`), `VersionMath` scheme/pre-release tags, download mirror rewriting, SHA digests, community reviews, and local update tracking.
- **Universal Runtime Bridge (`/runtime`)** — Web port of `AppArtifactType`, `RuntimeRouter`, and `RuntimeHostActivity` endpoint URL guarding (`https://` and `localhost` only), with interactive route testing and plugin gating.
- **Developer Profiles (`/developer/[username]`)** — Public GitHub profile and repository listings.
- **You & Library (`/you`)** — Local browser-persisted tracked apps, live update checks via `VersionMath`, Obtainium JSON import/export, saved/starred/recent lists, download mirror latency probes, and custom Forgejo hosts.
- **Appearance & Tweaks (`/tweaks`)** — Live switcher between **Manga** (`Day`/`Night`/`Nord` paper, `Anton` + `Noto Sans` + `JetBrains Mono`) and **Classic** (`Light`/`Dark`/`AMOLED`, `Nunito` + `Geist Mono`) personalities with all five original accent swatches, plus What's New history and open-source licenses.

## Local Development

```bash
npm install
npm run dev
```

Runs on `http://0.0.0.0:3000`.

## Environment Variables

See `.env.example` for optional server-side variables (`SUPERHYPER_REGISTRY_URL`, `KOMI_BACKEND_ORIGIN`, `GITHUB_TOKEN`).

## License

Built on [superhypersource/superhyperstore](https://github.com/superhypersource/superhyperstore) and [komi-store/komi-store](https://github.com/komi-store/komi-store) under the **Apache License 2.0** (`LICENSE`).
