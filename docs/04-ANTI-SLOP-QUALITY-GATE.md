# 04 — Anti-Slop Quality Gate (0–100 Rubric)

| Field | Value |
| --- | --- |
| Document ID | SHS-DOC-04 |
| Implementations | `superhyperstore-registry/scripts/anti-slop-gate.mjs` & `anti_slop_score.py` |
| Passing Threshold | `>= 60` (and zero hard-reject triggers) |

## 1. Hard-Rejection Rules (Score Forced to 0)

- Any hardcoded credential/API key pattern (`sk-...`, `AIza...`, `ghp_...`, `github_pat_...`, `AKIA...`, PEM private keys).
- Low-effort placeholder slop phrases (`todo: replace`, `lorem ipsum`, `my first ai wrapper`, `chatgpt clone`, `placeholder description`).

## 2. Scoring Breakdown (100 Points)

- **Metadata & Package Identity (30 pts):** Valid reverse-DNS `package_id` (15) + meaningful `summary`/`tagline` >= 20 chars (15).
- **Resource & APK Discipline (25 pts):** `max_apk_mb <= 25` (15; `<= 85` gives 10) + `min_ram_mb <= 2048` (10; `<= 4096` gives 6).
- **Token Efficiency (20 pts):** `offline-logic` or `local-slm` (20); `byok` or `hybrid` (12).
- **Release Provenance (15 pts):** `repo_url` + `release_tag` (10) + 64-char `sha256` (5).
- **Composability & Transparency (10 pts):** Declared `connectors` (5) + `permissions_reason` or verified developer identity (5).
