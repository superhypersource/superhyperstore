package zed.rainxch.core.data.superhyper

import io.ktor.client.HttpClient
import io.ktor.client.plugins.HttpRequestTimeoutException
import io.ktor.client.request.get
import io.ktor.client.statement.bodyAsText
import io.ktor.http.isSuccess
import kotlinx.io.IOException
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import zed.rainxch.core.domain.superhyper.AdProvider
import zed.rainxch.core.domain.superhyper.RuntimeTrack
import zed.rainxch.core.domain.superhyper.SponsorSlot
import zed.rainxch.core.domain.superhyper.SuperHyperAppManifest
import zed.rainxch.core.domain.superhyper.SuperHyperDeveloper
import zed.rainxch.core.domain.superhyper.SuperHyperRegistryRepository

@Serializable
data class RegistryCatalogDto(
    val apps: List<RegistryAppDto> = emptyList(),
)

@Serializable
data class RegistryAppDto(
    @SerialName("schema_version") val schemaVersion: String = "0.2",
    val name: String,
    val summary: String? = null,
    @SerialName("package_id") val packageId: String,
    val version: String,
    val type: String,
    @SerialName("runtime_track") val runtimeTrack: String = "native-android",
    @SerialName("artifact_type") val artifactType: String = ".apk",
    @SerialName("repo_url") val repoUrl: String? = null,
    @SerialName("release_tag") val releaseTag: String? = null,
    @SerialName("download_url") val downloadUrl: String? = null,
    val sha256: String? = null,
    @SerialName("min_ram_mb") val minRamMb: Int? = null,
    @SerialName("max_apk_mb") val maxApkMb: Int? = null,
    @SerialName("token_mode") val tokenMode: String? = null,
    @SerialName("ai_runtime_required") val aiRuntimeRequired: String? = null,
    @SerialName("source_platform") val sourcePlatform: String? = null,
    @SerialName("quality_score") val qualityScore: Int? = null,
    @SerialName("token_badge") val tokenBadge: String? = null,
    @SerialName("ram_tier") val ramTier: String? = null,
    @SerialName("hyper_keywords") val hyperKeywords: List<String> = emptyList(),
    val developer: RegistryDeveloperDto,
)

@Serializable
data class RegistryDeveloperDto(
    val github: String,
    @SerialName("upi_id") val upiId: String? = null,
    @SerialName("sponsor_url") val sponsorUrl: String? = null,
)

@Serializable
data class SponsorsFeedDto(
    val slots: List<SponsorSlotDto> = emptyList(),
)

@Serializable
data class SponsorSlotDto(
    val id: String,
    val placement: String = "home_featured",
    val title: String,
    val tagline: String,
    @SerialName("cta_label") val ctaLabel: String,
    @SerialName("target_url") val targetUrl: String,
    val badge: String = "Sponsor",
    val active: Boolean = true,
)

class CdnSuperHyperRegistryRepository(
    private val httpClient: HttpClient,
    private val registryBaseUrl: String = DEFAULT_REGISTRY_BASE_URL,
) : SuperHyperRegistryRepository,
    AdProvider {
    private val json = Json { ignoreUnknownKeys = true }

    override suspend fun fetchCatalog(): Result<List<SuperHyperAppManifest>> =
        fetchJson<RegistryCatalogDto>("$registryBaseUrl/apps.json").map { decoded ->
            decoded.apps.map { it.toDomain() }
        }

    override suspend fun filterByRam(maxRamMb: Int): Result<List<SuperHyperAppManifest>> =
        fetchCatalog().map { apps ->
            apps.filter { manifest ->
                val required = manifest.minRamMb ?: 0
                required <= maxRamMb
            }
        }

    override suspend fun fetchActiveSponsors(placement: String?): Result<List<SponsorSlot>> =
        fetchJson<SponsorsFeedDto>("$registryBaseUrl/sponsors.json").map { decoded ->
            decoded.slots
                .filter { it.active && (placement == null || it.placement == placement) }
                .map { it.toDomain() }
        }

    private suspend inline fun <reified T> fetchJson(url: String): Result<T> =
        try {
            val response = httpClient.get(url)
            if (!response.status.isSuccess()) {
                Result.failure(IllegalStateException("HTTP ${response.status.value}"))
            } else {
                Result.success(json.decodeFromString<T>(response.bodyAsText()))
            }
        } catch (e: HttpRequestTimeoutException) {
            Result.failure(e)
        } catch (e: IOException) {
            Result.failure(e)
        } catch (e: SerializationException) {
            Result.failure(e)
        }

    private fun RegistryAppDto.toDomain(): SuperHyperAppManifest =
        SuperHyperAppManifest(
            schemaVersion = schemaVersion,
            name = name,
            summary = summary,
            packageId = packageId,
            version = version,
            type = type,
            runtimeTrack = RuntimeTrack.fromId(runtimeTrack),
            artifactType = artifactType,
            repoUrl = repoUrl,
            releaseTag = releaseTag,
            downloadUrl = downloadUrl,
            sha256 = sha256,
            minRamMb = minRamMb,
            maxApkMb = maxApkMb,
            tokenMode = tokenMode,
            aiRuntimeRequired = aiRuntimeRequired,
            sourcePlatform = sourcePlatform,
            qualityScore = qualityScore,
            tokenBadge = tokenBadge,
            ramTier = ramTier,
            hyperKeywords = hyperKeywords,
            developer =
                SuperHyperDeveloper(
                    github = developer.github,
                    upiId = developer.upiId,
                    sponsorUrl = developer.sponsorUrl,
                ),
        )

    private fun SponsorSlotDto.toDomain(): SponsorSlot =
        SponsorSlot(
            id = id,
            placement = placement,
            title = title,
            tagline = tagline,
            ctaLabel = ctaLabel,
            targetUrl = targetUrl,
            badge = badge,
        )

    companion object {
        const val DEFAULT_REGISTRY_BASE_URL =
            "https://superhypersource.github.io/superhyperstore-registry"
    }
}
