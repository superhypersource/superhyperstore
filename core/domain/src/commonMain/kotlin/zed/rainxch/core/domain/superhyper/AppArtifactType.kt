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
    CLOUD_STREAM(setOf("shscloud"), "runtime-webrtc"),
    ;

    companion object {
        fun fromFileName(fileName: String): AppArtifactType {
            val ext = fileName.substringAfterLast('.', "").lowercase()
            return entries.firstOrNull { ext in it.extensions } ?: ANDROID_APK
        }
    }
}

enum class RuntimeTrack(val id: String) {
    NATIVE_ANDROID("native-android"),
    CAPACITOR_WEB("capacitor-web"),
    WEBVIEW_ONLY("webview-only"),
    PROOT_LINUX("proot-linux"),
    LOCAL_SLM("local-slm"),
    WINE_BOX64("wine-box64"),
    ;

    companion object {
        fun fromId(value: String): RuntimeTrack =
            entries.firstOrNull { it.id == value } ?: NATIVE_ANDROID
    }
}

enum class SurfaceMode {
    NATIVE_INSTALLER,
    WEBVIEW_LOCALHOST,
    TERMINAL_UI,
    X11_WAYLAND,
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
    fun resolveAdapter(type: AppArtifactType): RuntimeAdapter? =
        adapters.firstOrNull { type in it.supportedTypes }

    suspend fun launch(spec: RuntimeLaunchSpec): RuntimeState {
        val adapter =
            resolveAdapter(spec.artifactType)
                ?: return RuntimeState.Error("Unsupported artifact: ${spec.artifactType}")

        val pluginId = adapter.requiredPluginId
        if (pluginId != null && !adapter.isPluginInstalled()) {
            val sizeHint =
                when (pluginId) {
                    "runtime-proot-slm" -> 120
                    "runtime-proot-linux" -> 180
                    "runtime-wine-box64" -> 650
                    else -> 50
                }
            return RuntimeState.MissingPlugin(pluginId, sizeHint)
        }

        return adapter.start(spec)
    }
}
