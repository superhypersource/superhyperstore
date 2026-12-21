# 03 — superhyper.json Manifest Specification (v0.2 & v1.0)

| Field | Value |
| --- | --- |
| Document ID | SHS-DOC-03 |
| Schema Dialect | JSON Schema Draft 2020-12 |
| Canonical Schema | `superhyperstore-registry/schema/superhyper.schema.json` |

## 1. Required Fields

- `schema_version`: `"0.2"` or `"1.0"`
- `name`: Display name (2–64 chars)
- `package_id`: Reverse-DNS identifier matching `<package_id>.json` in `apps/`
- `version`: Semver string (`X.Y.Z[-prerelease]`)
- `type`: `utility-module | ai-tool | local-slm | developer-tool | media-tool | productivity`
- `runtime_track`: `native-android | capacitor-web | webview-only | proot-linux | local-slm | wine-box64 | darling-arm64 | touchhle-compat`
- `artifact_type`: `.apk | .html | .zip | .wasm | .py | .gguf | .onnx | .AppImage | .exe | .msi | .dmg | .app | .ipa | .shscloud`
- `developer.github`: Maintainer GitHub handle (plus optional `upi_id` and `sponsor_url`)

## 2. Token Efficiency & Resource Badges

- `offline-logic` -> `Zero-Token`
- `local-slm` -> `Local-SLM`
- `byok` -> `BYOK`
- `hybrid` -> `Hybrid`
- `min_ram_mb` maps to `ram_tier`: `<=512` (`ultra-lite`), `<=2048` (`lite`), `<=4096` (`standard`), `>4096` (`high-ram`).
