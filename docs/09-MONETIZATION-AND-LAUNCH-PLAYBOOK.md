# 09 — Monetization & Open-Source Launch Playbook

| Field | Value |
| --- | --- |
| Document ID | SHS-DOC-09 |
| Sponsor Feed | `superhyperstore-registry/sponsors.json` |

## 1. Zero-Tracking Ethical Monetization

- **0% Creator Commission:** Developers retain 100% of direct `upi://pay` tips and GitHub Sponsors links (`developer.sponsor_url` / `.github/FUNDING.yml`).
- **Static `sponsors.json` (`AdProvider`):** Full-width `SponsorBannerCard` slots in `HomeRoot.kt` and the web storefront load static JSON over GitHub Pages CDN with zero user identifiers, zero click tracking, and explicit `expires_at` timestamps.
- **Maintainer Governance:** Any PR modifying `sponsors.json`, `schema/`, `scripts/`, or `.github/` triggers `require_maintainer_review_for_infra` in `.cm/gitstream.cm`.

## 2. Launch Checklist

1. Publish signed `superhyperstore` APK (`v1.9.4-shs.x`) + `.sha256` on GitHub Releases.
2. Verify `superhyperstore-registry` GitHub Pages deploys `apps.json`, `sponsors.json`, `index.html`, `converter.html`, and `demo/*.html`.
3. Feature `superhyperstore-starter` in `sponsors.json` so AI Studio and Universal Converter builders can ship their first APK in under 2 minutes.
