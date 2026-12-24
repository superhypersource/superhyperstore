# SuperHyperStore

Open-source app and AI module store built with **Next.js 15 (App Router)**, **React 19**, and **Tailwind CSS v4** for the **[superhypersource](https://github.com/superhypersource)** ecosystem.

## Live App & Ecosystem Links

- **Live Web Store (`github.io`):** [https://superhypersource.github.io/superhyperstore-registry/](https://superhypersource.github.io/superhyperstore-registry/)
- **Submit Project &amp; Claim Verified Badge:** [submit.html](https://superhypersource.github.io/superhyperstore-registry/submit.html)
- **Recreate Any Open-Source App (StitchOS Pocket):** [recreate.html](https://superhypersource.github.io/superhyperstore-registry/recreate.html)
- **Universal Software-to-APK Converter:** [converter.html](https://superhypersource.github.io/superhyperstore-registry/converter.html)
- **0% Commission UPI Tipping (UPI-PG):** [demo/tipping.html](https://superhypersource.github.io/superhyperstore-registry/demo/tipping.html)
- **Organization Hub &amp; Dependency Map:** `/org` (All 9 connected repos, releases &amp; quickstart)
- **Download Latest APK (v1.9.4-shs.4):** [GitHub Releases](https://github.com/superhypersource/superhyperstore/releases/tag/v1.9.4-shs.4)
- **Starter Template (AI-to-APK):** [superhyperstore-starter](https://github.com/superhypersource/superhyperstore-starter)
- **CDN Registry Feed (`apps.json`):** [superhyperstore-registry](https://github.com/superhypersource/superhyperstore-registry)
- **StitchOS Pocket Blueprint:** [1nsharma-labs/stitchos-pocket](https://github.com/1nsharma-labs/stitchos-pocket)
- **UPI-PG Tipping Engine:** [1nsharma-labs/upi-pg](https://github.com/1nsharma-labs/upi-pg)

## Connected `superhypersource` Repositories

- **App Store & Core:** [superhyperstore](https://github.com/superhypersource/superhyperstore) · [superhyperstore-registry](https://github.com/superhypersource/superhyperstore-registry) · [superhyperstore-starter](https://github.com/superhypersource/superhyperstore-starter)
- **Dev Tools & CLI:** [super-cli](https://github.com/superhypersource/super-cli) · [hypergit](https://github.com/superhypersource/hypergit) · [devstack-box](https://github.com/superhypersource/devstack-box)
- **Frontend & Launch:** [repostitch](https://github.com/superhypersource/repostitch) · [repostitch-launch](https://github.com/superhypersource/repostitch-launch) · [.github](https://github.com/superhypersource/.github)

## Features

- **Explore & Zero-Server CDN Registry (`/`)** — Live catalog from `https://superhypersource.github.io/superhyperstore-registry/apps.json` with RAM-tier filtering, zero-tracking `sponsors.json` banners, and open-source app discovery with platform and category filters.
- **GitHub Trending (`/trending`)** — Live GitHub search for most-starred, rising, and active & popular open-source repositories, each opening a full SuperHyperStore app page with releases, APK downloads, and library features.
- **GitHub Sign-in (`/login`)** — OAuth Device Flow using the built-in public client id (override with `GITHUB_CLIENT_ID`) stored in an encrypted httpOnly session cookie, plus personal access token fallback.
- **Deploy Your Own Project (`/deploy`)** — Sign in with GitHub, pick a public repository you can push to, install an existing `.apk` release asset directly, or dispatch `deploy-web-apk.yml` to wrap your project's web URL into a signed WebView APK and download the release artifact.
- **Organization Ecosystem Hub (`/org`)** — Connected landing page for all 9 `superhypersource` repositories with interactive dependency map, live GitHub releases/assets/SHA digests, direct APK downloads, and a copy-ready Setup & Quickstart guide.
- **Merge Studio (`/merge`)** — Build and validate `superhyper.bundle/v1` manifests (`superhyper.json`) and export `.github/workflows/build-merged-apk.yml`.
- **Top Charts (`/charts`)** — Ranked open-source releases sorted by stars, downloads, or recent updates across platforms.
- **Multi-Forge Search & URL Parser (`/search`)** — Search GitHub, Codeberg, and custom Forgejo instances, or paste a direct repository URL to open its app page.
- **App Details (`/apps/[owner]/[repo]`)** — README markdown rendering, release notes and binary assets with platform detection, version scheme tags, download mirror rewriting, SHA digests, community reviews, and bounded in-memory caching for large release histories (e.g. `2dust/v2rayN`).
- **Universal Runtime Bridge (`/runtime`)** — Interactive endpoint URL guard (`https://` and `localhost` only) and runtime track launcher.
- **Developer Profiles (`/developer/[username]`)** — Public GitHub profile and repository listings.
- **Library & Update Tracking (`/you`)** — Local browser-persisted tracked apps, live update checks, Obtainium JSON import/export, saved/starred/recent lists, mirror latency probes, and custom Forgejo hosts.
- **Brand & Appearance (`/tweaks`)** — Original **SuperHyperStore** Hypercube **H** logo kit (light & dark variants with downloads), **Hyper Studio** and **Blueprint Sharp** design systems, `Light` / `Dark` / `OLED Black` modes, and six accent colors.

## Local Development

```bash
npm install
npm run dev
```

Runs on `http://0.0.0.0:3000`.

## Environment Variables

All variables are optional; the app runs cleanly with defaults when omitted. See `.env.example`:

- `SUPERHYPER_REGISTRY_URL` — Override the GitHub Pages CDN registry URL
- `KOMI_BACKEND_ORIGIN` — Override the upstream open-source store catalog API origin
- `GITHUB_TOKEN` — Optional server-side GitHub token for higher API rate limits
- `GITHUB_CLIENT_ID` — Override the OAuth Device Flow client id (defaults to the built-in SuperHyperStore app id)
- `AUTH_SECRET` — 16+ character secret used to encrypt GitHub session and device-flow cookies (AES-256-GCM); set it in production to keep sessions valid across restarts
- `DEPLOY_GITHUB_TOKEN` — Token that can dispatch `deploy-web-apk.yml` on `superhypersource/superhyperstore` (Actions read/write + Contents write); falls back to `GITHUB_TOKEN`

## License

Apache License 2.0 (`LICENSE`).
