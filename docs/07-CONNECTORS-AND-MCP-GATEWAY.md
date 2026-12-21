# 07 — Connectors, UPI 0% Commission & Phase 3 MCP Gateway

| Field | Value |
| --- | --- |
| Document ID | SHS-DOC-07 |
| Domain Helpers | `SuperHyperRegistryModels.kt` (`buildUpiPaymentUri`) |

## 1. Cross-App Connectors

Manifests declare typed I/O pipelines under `connectors`:
- `accepts_input`: MIME types or structured payloads accepted (e.g., `application/pdf`, `text/plain`, `audio/wav`).
- `outputs`: Produced MIME types.
- `android_actions`: Exported `Intent` actions enabling zero-glue tool chaining.

## 2. 0% Commission UPI Tipping

- Developers specify `developer.upi_id` in `superhyper.json`.
- Both the KMP client (`buildUpiPaymentUri`) and web storefront (`SuperHyperStoreData.buildUpiUri`) construct standard `upi://pay?pa=<handle>&pn=<name>&cu=INR[&am=<inr>]&tn=<note>` intents.
- Funds transfer directly between user UPI app and creator VPA with 0% platform cut and no server-side payment ledger.

## 3. Phase 3 MCP & BYOK Vault

- `connectors.mcp_tools` reserves capability declarations for Phase 3 Model Context Protocol tool exposure.
- Any cloud-backed app (`byok` / `hybrid`) must never ship hardcoded API keys (enforced by Anti-Slop secret regexes) and must read user-supplied keys via hardware-backed keystore storage.
