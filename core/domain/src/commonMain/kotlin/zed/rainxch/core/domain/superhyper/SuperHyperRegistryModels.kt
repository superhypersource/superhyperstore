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
    val sourcePlatform: String? = null,
    val qualityScore: Int? = null,
    val tokenBadge: String? = null,
    val ramTier: String? = null,
    val hyperKeywords: List<String> = emptyList(),
    val developer: SuperHyperDeveloper,
)

fun buildUpiPaymentUri(
    upiId: String,
    recipientName: String,
    amountInr: Int? = null,
    note: String? = null,
): String {
    val cleanPa = encodeQueryComponent(upiId.trim())
    val cleanPn = encodeQueryComponent(recipientName.trim())
    val cleanTn = encodeQueryComponent((note ?: "SuperHyperStore 0% Tip").trim())
    val amountPart = if (amountInr != null && amountInr > 0) "&am=$amountInr" else ""
    return "upi://pay?pa=$cleanPa&pn=$cleanPn&cu=INR$amountPart&tn=$cleanTn"
}

private fun encodeQueryComponent(value: String): String {
    val out = StringBuilder(value.length)
    for (byte in value.encodeToByteArray()) {
        val code = byte.toInt() and 0xFF
        val ch = code.toChar()
        val unreserved = ch in 'a'..'z' || ch in 'A'..'Z' || ch in '0'..'9' || ch == '-' || ch == '_' || ch == '.' || ch == '~'
        if (unreserved) {
            out.append(ch)
        } else {
            out.append('%')
            out.append("0123456789ABCDEF"[code ushr 4])
            out.append("0123456789ABCDEF"[code and 0x0F])
        }
    }
    return out.toString()
}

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
