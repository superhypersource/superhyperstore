# SuperHyperStore Architecture

Fork of [komi-store/komi-store](https://github.com/komi-store/komi-store) (Apache-2.0) built under `superhypersource`.

## Repositories

1. `superhyperstore`: Kotlin/Compose Multiplatform client with:
   - `zed.rainxch.core.domain.superhyper.AppArtifactType` and `RuntimeRouter` (pluggable runtime bridge)
   - `zed.rainxch.core.domain.superhyper.SuperHyperRegistryRepository` and `AdProvider`
   - `zed.rainxch.core.data.superhyper.CdnSuperHyperRegistryRepository` (fetches `apps.json` and `sponsors.json` from `superhyperstore-registry` GitHub Pages CDN; swappable to a self-hosted `devstack-box` ad microservice)
   - `zed.rainxch.githubstore.runtime.RuntimeHostActivity` (v1 WebView + `SuperHyperBridge` JS host for allowed HTTPS/localhost apps)
2. `superhyperstore-registry`: Git-backed app catalog, `sponsors.json` ethical ad feed, `superhyper.schema.json` v0.2, and `.cm/gitstream.cm` PR auto-merge automation.
3. `superhyperstore-starter`: Developer template supporting Google AI Studio native Android (pure Gradle) and Capacitor web builds.
