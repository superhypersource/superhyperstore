package zed.rainxch.githubstore.runtime

import android.annotation.SuppressLint
import android.os.Bundle
import android.view.Gravity
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import zed.rainxch.core.domain.superhyper.SurfaceMode

class RuntimeHostActivity : ComponentActivity() {
    private var webView: WebView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val modeName = intent.getStringExtra(EXTRA_SURFACE_MODE) ?: SurfaceMode.WEBVIEW_LOCALHOST.name
        val mode = SurfaceMode.entries.firstOrNull { it.name == modeName } ?: SurfaceMode.WEBVIEW_LOCALHOST
        val title = intent.getStringExtra(EXTRA_APP_TITLE).orEmpty()
        val version = intent.getStringExtra(EXTRA_APP_VERSION).orEmpty()
        val packageId = intent.getStringExtra(EXTRA_PACKAGE_ID).orEmpty()
        val runtimeTrack = intent.getStringExtra(EXTRA_RUNTIME_TRACK).orEmpty()
        val endpoint = intent.getStringExtra(EXTRA_ENDPOINT)

        val container = FrameLayout(this)
        when (mode) {
            SurfaceMode.WEBVIEW_LOCALHOST -> {
                if (endpoint != null && isAllowedEndpoint(endpoint)) {
                    val view = buildWebView(endpoint, title, version, packageId, runtimeTrack)
                    webView = view
                    container.addView(view)
                } else {
                    container.addView(statusText("Invalid or unsupported runtime endpoint."))
                }
            }
            SurfaceMode.TERMINAL_UI -> {
                container.addView(statusText("PRoot / Python runtime plugin not installed."))
            }
            SurfaceMode.X11_WAYLAND -> {
                container.addView(statusText("Wine / Box64 display plugin not installed."))
            }
            SurfaceMode.DARLING_BRIDGE -> {
                container.addView(statusText("Darling macOS compatibility plugin not installed."))
            }
            SurfaceMode.TOUCHHLE_COMPAT -> {
                container.addView(statusText("touchHLE iOS compatibility plugin not installed."))
            }
            SurfaceMode.REMOTE_STREAM -> {
                container.addView(statusText("WebRTC cloud stream plugin not installed."))
            }
            SurfaceMode.NATIVE_INSTALLER -> {
                container.addView(statusText("Opening native Android package installer."))
            }
        }
        setContentView(container)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun buildWebView(
        endpoint: String,
        appTitle: String,
        appVersion: String,
        packageId: String,
        runtimeTrack: String,
    ): WebView =
        WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            addJavascriptInterface(
                SuperHyperJsBridge(appTitle, appVersion, packageId, runtimeTrack),
                "SuperHyperBridge",
            )
            webViewClient =
                object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        view: WebView?,
                        request: WebResourceRequest?,
                    ): Boolean {
                        val url = request?.url?.toString() ?: return true
                        return !isAllowedEndpoint(url)
                    }
                }
            loadUrl(endpoint)
        }

    private fun statusText(message: String): TextView =
        TextView(this).apply {
            text = message
            gravity = Gravity.CENTER
        }

    private fun isAllowedEndpoint(url: String): Boolean =
        url.startsWith("https://") ||
            url.startsWith("http://127.0.0.1:") ||
            url.startsWith("http://localhost:")

    override fun onDestroy() {
        webView?.destroy()
        webView = null
        super.onDestroy()
    }

    private class SuperHyperJsBridge(
        private val title: String,
        private val version: String,
        private val packageId: String,
        private val runtimeTrack: String,
    ) {
        @JavascriptInterface
        fun getAppTitle(): String = title

        @JavascriptInterface
        fun getAppVersion(): String = version

        @JavascriptInterface
        fun getPackageId(): String = packageId

        @JavascriptInterface
        fun getRuntimeTrack(): String = runtimeTrack
    }

    companion object {
        const val EXTRA_SURFACE_MODE = "surface_mode"
        const val EXTRA_ENDPOINT = "endpoint"
        const val EXTRA_APP_TITLE = "app_title"
        const val EXTRA_APP_VERSION = "app_version"
        const val EXTRA_PACKAGE_ID = "package_id"
        const val EXTRA_RUNTIME_TRACK = "runtime_track"
    }
}
