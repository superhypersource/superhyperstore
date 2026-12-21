package zed.rainxch.core.domain.superhyper

enum class AppArtifactType(
    val extensions: Set<String>,
    val runtimePluginId: String?,
) {
    ANDROID_APK(setOf("apk"), null),
    WEB_BUNDLE(setOf("html", "zip", "web"), null),
    WASM_MODULE(setOf("wasm"), null),
    PYTHON_OR_SLM(setOf("py", "gguf", "onnx"), "runtime-proot-slm"),
    LINUX_BINARY(setOf("appimage", "sh", "elf"), "runtime-proot-linux"),
    WINDOWS_EXE(setOf("exe", "msi"), "runtime-wine-box64"),
    MACOS_BUNDLE(setOf("dmg", "app"), "runtime-darling-arm64"),
    IOS_IPA(setOf("ipa"), "runtime-touchhle"),
    CLOUD_STREAM(setOf("shscloud"), "runtime-webrtc"),
    ;

    companion object {
        fun fromFileName(fileName: String): AppArtifactType {
            val ext = fileName.substringAfterLast('.', "").lowercase()
            return entries.firstOrNull { ext in it.extensions } ?: ANDROID_APK
        }
    }
}

enum class RuntimeTrack(
    val id: String,
) {
    NATIVE_ANDROID("native-android"),
    CAPACITOR_WEB("capacitor-web"),
    WEBVIEW_ONLY("webview-only"),
    PROOT_LINUX("proot-linux"),
    LOCAL_SLM("local-slm"),
    WINE_BOX64("wine-box64"),
    DARLING_ARM64("darling-arm64"),
    TOUCHHLE_COMPAT("touchhle-compat"),
    ;

    companion object {
        fun fromId(value: String): RuntimeTrack = entries.firstOrNull { it.id == value } ?: NATIVE_ANDROID
    }
}

enum class SurfaceMode {
    NATIVE_INSTALLER,
    WEBVIEW_LOCALHOST,
    TERMINAL_UI,
    X11_WAYLAND,
    DARLING_BRIDGE,
    TOUCHHLE_COMPAT,
    REMOTE_STREAM,
}

data class RuntimeLaunchSpec(
    val appId: String,
    val title: String,
    val artifactPath: String,
    val artifactType: AppArtifactType,
    val runtimeTrack: RuntimeTrack = RuntimeTrack.NATIVE_ANDROID,
    val entryUrl: String? = null,
    val extraArgs: List<String> = emptyList(),
)

sealed interface RuntimeState {
    data object Ready : RuntimeState

    data class MissingPlugin(
        val pluginId: String,
        val estimatedSizeMb: Int,
    ) : RuntimeState

    data class Starting(
        val statusText: String,
    ) : RuntimeState

    data class Running(
        val surfaceMode: SurfaceMode,
        val endpoint: String? = null,
    ) : RuntimeState

    data class Error(
        val message: String,
    ) : RuntimeState
}

interface RuntimeAdapter {
    val supportedTypes: Set<AppArtifactType>
    val requiredPluginId: String?

    suspend fun isPluginInstalled(): Boolean

    suspend fun start(spec: RuntimeLaunchSpec): RuntimeState

    suspend fun stop(appId: String)
}

class RuntimeRouter(
    private val adapters: List<RuntimeAdapter>,
) {
    fun resolveAdapter(type: AppArtifactType): RuntimeAdapter? = adapters.firstOrNull { type in it.supportedTypes }

    suspend fun launch(spec: RuntimeLaunchSpec): RuntimeState {
        val adapter = resolveAdapter(spec.artifactType)
        val pluginId = adapter?.requiredPluginId
        return when {
            adapter == null -> {
                RuntimeState.Error("Unsupported artifact: ${spec.artifactType}")
            }

            pluginId != null && !adapter.isPluginInstalled() -> {
                RuntimeState.MissingPlugin(pluginId, estimatePluginSizeMb(pluginId))
            }

            else -> {
                adapter.start(spec)
            }
        }
    }

    private fun estimatePluginSizeMb(pluginId: String): Int =
        when (pluginId) {
            "runtime-proot-slm" -> SIZE_PROOT_SLM_MB
            "runtime-proot-linux" -> SIZE_PROOT_LINUX_MB
            "runtime-wine-box64" -> SIZE_WINE_BOX64_MB
            "runtime-darling-arm64" -> SIZE_DARLING_MB
            "runtime-touchhle" -> SIZE_TOUCHHLE_MB
            else -> SIZE_DEFAULT_PLUGIN_MB
        }

    companion object {
        private const val SIZE_PROOT_SLM_MB = 120
        private const val SIZE_PROOT_LINUX_MB = 180
        private const val SIZE_WINE_BOX64_MB = 650
        private const val SIZE_DARLING_MB = 160
        private const val SIZE_TOUCHHLE_MB = 80
        private const val SIZE_DEFAULT_PLUGIN_MB = 50
    }
}
