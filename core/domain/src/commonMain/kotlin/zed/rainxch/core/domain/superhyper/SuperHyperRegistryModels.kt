package zed.rainxch.core.domain.superhyper

data class SuperHyperDeveloper(
    val github: String,
    val upiId: String? = null,
    val sponsorUrl: String? = null,
)

data class SuperHyperAppManifest(
    val schemaVersion: String,
    val name: String,
    val summary: String? = null,
    val packageId: String,
    val version: String,
    val type: String,
    val runtimeTrack: RuntimeTrack,
    val artifactType: String,
    val repoUrl: String? = null,
    val releaseTag: String? = null,
    val downloadUrl: String? = null,
    val sha256: String? = null,
    val minRamMb: Int? = null,
    val maxApkMb: Int? = null,
    val tokenMode: String? = null,
    val aiRuntimeRequired: String? = null,
    val developer: SuperHyperDeveloper,
)

data class SponsorSlot(
    val id: String,
    val placement: String,
    val title: String,
    val tagline: String,
    val ctaLabel: String,
    val targetUrl: String,
    val badge: String,
)

interface AdProvider {
    suspend fun fetchActiveSponsors(placement: String? = null): Result<List<SponsorSlot>>
}

interface SuperHyperRegistryRepository {
    suspend fun fetchCatalog(): Result<List<SuperHyperAppManifest>>

    suspend fun filterByRam(maxRamMb: Int): Result<List<SuperHyperAppManifest>>
}
