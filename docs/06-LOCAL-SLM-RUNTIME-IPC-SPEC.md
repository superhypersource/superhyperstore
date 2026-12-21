# 06 — Shared Local SLM Runtime v1 IPC Specification

| Field | Value |
| --- | --- |
| Document ID | SHS-DOC-06 |
| Runtime Track | `local-slm` (`runtime-proot-slm`) |
| Formats | `.gguf`, `.onnx`, `.litert` / `.tflite`, `.py` |

## 1. Design Goal

Instead of bundling duplicate 1B–3B parameter model weights inside multiple apps, SuperHyperStore routes `local-slm` packages through a single shared runtime plugin (`runtime-proot-slm`) managed by `RuntimeRouter` and `RuntimeHostActivity`.

## 2. Deterministic v1 IPC Contract (Text-In -> Text-Out)

- **Android Intent / ContentProvider:** Consumer apps declare `ai_runtime_required: "runtime-proot-slm"` and send bounded text prompts via Android `Intent` extras or `ContentProvider` query URIs.
- **Local Loopback Daemon:** When `SurfaceMode.WEBVIEW_LOCALHOST` or `SurfaceMode.TERMINAL_UI` is active, the PRoot Alpine ARM64 daemon binds strictly to `http://127.0.0.1:<port>` (never `0.0.0.0`), enforced by `RuntimeHostActivity.isAllowedEndpoint`.
- **Resource Discipline:** Manifests declare explicit `min_ram_mb` ceilings so `CdnSuperHyperRegistryRepository.filterByRam` hides incompatible models on 2–4 GB RAM devices.
