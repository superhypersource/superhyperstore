# 08 — Security, Threat Model & 2026–2027 Compliance

| Field | Value |
| --- | --- |
| Document ID | SHS-DOC-08 |

## 1. Threat Model & Automated Mitigations

- **Hardcoded Secrets in AI-Generated Apps:** Blocked at both `superhyperstore-starter` build time and `superhyperstore-registry` PR ingestion (`anti-slop-gate.mjs` / `anti_slop_score.py`).
- **Tampered Release Binaries:** Every release enforces `sha256` verification against the GitHub Release `.sha256` artifact and signing certificate consistency (inherited from Komi Store APK Inspect).
- **WebView Bridge Abuse:** `RuntimeHostActivity` disables `allowFileAccess` and `allowContentAccess`, and blocks navigation outside `https://`, `http://127.0.0.1:`, and `http://localhost:`.
- **Telemetry & Tracking:** `sponsors.json` enforces `"tracking": "none"` with zero third-party ad SDKs or behavioral cookies.

## 2. VirusTotal & Malware Policy

- Do **not** integrate the VirusTotal Public API into automated store pipelines (prohibited for commercial/automated product scanning and capped at 4 req/min, 500 req/day).
- Automated static checks raise signal quality but do not constitute formal malware certification; users should inspect APK permissions (`permissions_reason`) and signing keys before installing.

## 3. Android Developer Verification (2026–2027)

- Track Android Developer Verification timelines (August 2026 APIs / limited account, September 30, 2026 regional rollout, 2027 global rollout, open-source/student exemptions, D-U-N-S, and ADB/advanced install flows).
- Preserve `google_verified` boolean support in `superhyper.schema.json` and documented Shizuku / PackageInstaller / ADB paths without bypassing OS security prompts.
