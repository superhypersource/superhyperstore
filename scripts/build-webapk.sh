#!/usr/bin/env bash
set -euo pipefail

# Builds a tiny signed WebView APK with the Android SDK command line tools.
# No Gradle or third-party dependencies are needed.
#
# Inputs (environment):
#   APP_NAME     Display name shown under the launcher icon
#   START_URL    https URL loaded by the WebView
#   SLUG         Short lowercase identifier (letters/digits/dashes)
#   SOURCE_REPO  GitHub repository being deployed (metadata only)
#   VERSION_CODE Numeric version code (default: 1)
#   GITHUB_RUN_NUMBER Used in the release tag when available

APP_NAME="${APP_NAME:-}"
START_URL="${START_URL:-}"
SLUG="${SLUG:-}"
SOURCE_REPO="${SOURCE_REPO:-}"
VERSION_CODE="${VERSION_CODE:-1}"

if [[ -z "$APP_NAME" || -z "$START_URL" || -z "$SLUG" ]]; then
  echo "::error::app_name, start_url and slug are required" >&2
  exit 1
fi

clean_url="$(printf '%s' "$START_URL" | tr -d '\r\n' | sed -E 's/^[[:space:]]+//; s/[[:space:]]+$//')"
if [[ ${#clean_url} -gt 500 ]] || ! printf '%s' "$clean_url" | grep -Eq '^https?://[A-Za-z0-9._~:/?#@!$&()*+,;=%-]+$'; then
  echo "::error::start_url must be an http(s) URL without spaces or quotes" >&2
  exit 1
fi

safe_slug="$(printf '%s' "$SLUG" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//' | cut -c1-24 | sed -E 's/-+$//')"
[[ -n "$safe_slug" ]] || safe_slug="app"

safe_name="$(printf '%s' "$APP_NAME" | tr -d '\r\n' | sed -E 's/[^A-Za-z0-9 ._+-]//g' | sed -E 's/[[:space:]]+/ /g; s/^ //; s/ $//' | cut -c1-48)"
[[ -n "$safe_name" ]] || safe_name="SuperHyperStore App"

safe_repo="$(printf '%s' "$SOURCE_REPO" | sed -E 's/[^A-Za-z0-9_./ -]//g' | cut -c1-160)"

version_code="$(printf '%s' "$VERSION_CODE" | tr -cd '0-9' | cut -c1-9)"
[[ -n "$version_code" ]] || version_code="1"

pkg_suffix="$(printf '%s' "$safe_slug" | tr -d '-')"
[[ -n "$pkg_suffix" ]] || pkg_suffix="app"
pkg="app.superhyperstore.webapk.w${pkg_suffix}"
pkg_path="${pkg//./\/}"

SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
if command -v cygpath >/dev/null 2>&1; then
  SDK="$(cygpath -u "$SDK")"
fi
if [[ ! -d "$SDK/platforms" || ! -d "$SDK/build-tools" ]]; then
  echo "::error::Android SDK with platforms and build-tools not found at $SDK" >&2
  exit 1
fi

PLATFORM_DIR="$(find "$SDK/platforms" -maxdepth 1 -mindepth 1 -type d -name 'android-*' | sort -V | tail -n 1)"
BUILD_TOOLS_DIR="$(find "$SDK/build-tools" -maxdepth 1 -mindepth 1 -type d | sort -V | tail -n 1)"
ANDROID_JAR="$PLATFORM_DIR/android.jar"

if [[ -z "$PLATFORM_DIR" || ! -f "$ANDROID_JAR" || -z "$BUILD_TOOLS_DIR" ]]; then
  echo "::error::Could not locate android.jar or build-tools in $SDK" >&2
  exit 1
fi

resolve_tool() {
  local name="$1"
  if [[ -x "$BUILD_TOOLS_DIR/$name" ]]; then
    printf '%s' "$BUILD_TOOLS_DIR/$name"
  elif [[ -f "$BUILD_TOOLS_DIR/$name.exe" ]]; then
    printf '%s' "$BUILD_TOOLS_DIR/$name.exe"
  else
    echo "::error::Missing build-tools binary: $name in $BUILD_TOOLS_DIR" >&2
    exit 1
  fi
}

AAPT2="$(resolve_tool aapt2)"
ZIPALIGN="$(resolve_tool zipalign)"

if command -v javac >/dev/null 2>&1 && command -v keytool >/dev/null 2>&1; then
  JAVA_BIN="$(command -v java)"
  JAVAC_BIN="$(command -v javac)"
  JAR_BIN="$(command -v jar)"
  KEYTOOL_BIN="$(command -v keytool)"
elif [[ -n "${JAVA_HOME:-}" ]]; then
  JH="$JAVA_HOME"
  if command -v cygpath >/dev/null 2>&1; then
    JH="$(cygpath -u "$JH")"
  fi
  JAVA_BIN="$JH/bin/java"
  JAVAC_BIN="$JH/bin/javac"
  JAR_BIN="$JH/bin/jar"
  KEYTOOL_BIN="$JH/bin/keytool"
else
  echo "::error::JDK not found; set JAVA_HOME or add java/javac to PATH" >&2
  exit 1
fi

D8_JAR="$BUILD_TOOLS_DIR/lib/d8.jar"
APKSIGNER_JAR="$BUILD_TOOLS_DIR/lib/apksigner.jar"
if [[ ! -f "$D8_JAR" || ! -f "$APKSIGNER_JAR" ]]; then
  echo "::error::d8.jar or apksigner.jar missing from $BUILD_TOOLS_DIR/lib" >&2
  exit 1
fi

WORK="$(mktemp -d)"
cleanup() {
  rm -rf "$WORK"
}
trap cleanup EXIT

mkdir -p "$WORK/res/values" "$WORK/res/drawable" "$WORK/src/$pkg_path" "$WORK/gen" "$WORK/classes" "$WORK/dex"

cat > "$WORK/AndroidManifest.xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="${pkg}">
    <uses-permission android:name="android.permission.INTERNET" />
    <application
        android:label="@string/app_name"
        android:icon="@drawable/ic_launcher"
        android:usesCleartextTraffic="true"
        android:theme="@android:style/Theme.Material.Light.NoActionBar">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
EOF

cat > "$WORK/res/values/strings.xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${safe_name}</string>
</resources>
EOF

cat > "$WORK/res/drawable/ic_launcher.xml" <<'EOF'
<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path android:fillColor="#4F46E5" android:pathData="M0,0h108v108h-108z" />
    <path android:fillColor="#22D3EE" android:pathData="M0,78L108,46L108,108L0,108Z" />
    <path android:fillColor="#FFFFFF" android:pathData="M54,22L84,84H70L64,72H44L38,84H24L54,22ZM54,45L47,62H61L54,45Z" />
</vector>
EOF

cat > "$WORK/src/$pkg_path/MainActivity.java" <<EOF
package ${pkg};

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    private static final String START_URL = "${clean_url}";
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setSupportZoom(false);
        webView.setWebViewClient(new WebViewClient());
        setContentView(webView);
        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(START_URL);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
EOF

echo "Compiling resources with $AAPT2"
"$AAPT2" compile --dir "$WORK/res" -o "$WORK/compiled.zip"
"$AAPT2" link \
  -o "$WORK/base.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$WORK/AndroidManifest.xml" \
  -R "$WORK/compiled.zip" \
  --java "$WORK/gen" \
  --min-sdk-version 21 \
  --target-sdk-version 34 \
  --version-code "$version_code" \
  --version-name "1.0.${version_code}" \
  --auto-add-overlay

echo "Compiling WebView activity"
"$JAVAC_BIN" -encoding UTF-8 -source 8 -target 8 -Xlint:-options \
  -bootclasspath "$ANDROID_JAR" -classpath "$ANDROID_JAR" \
  -d "$WORK/classes" "$WORK/src/$pkg_path/MainActivity.java"

echo "Dexing with d8"
mapfile -t class_files < <(find "$WORK/classes" -name '*.class')
"$JAVA_BIN" -cp "$D8_JAR" com.android.tools.r8.D8 --release --lib "$ANDROID_JAR" \
  --output "$WORK/dex" "${class_files[@]}"

if [[ ! -f "$WORK/dex/classes.dex" ]]; then
  echo "::error::d8 did not produce classes.dex" >&2
  exit 1
fi

"$JAR_BIN" -ufM "$WORK/base.apk" -C "$WORK/dex" classes.dex

echo "Zipaligning and signing"
"$ZIPALIGN" -f 4 "$WORK/base.apk" "$WORK/aligned.apk"
"$KEYTOOL_BIN" -genkeypair -noprompt \
  -keystore "$WORK/webapk.keystore" \
  -storepass android -keypass android \
  -alias webapk -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=SuperHyperStore WebAPK, OU=Apps, O=SuperHyperStore, C=IN" >/dev/null 2>&1

apk_out="$WORK/superhyperstore-webapk-${safe_slug}.apk"
"$JAVA_BIN" -jar "$APKSIGNER_JAR" sign \
  --ks "$WORK/webapk.keystore" \
  --ks-pass pass:android --key-pass pass:android \
  --ks-key-alias webapk \
  --out "$apk_out" "$WORK/aligned.apk"
"$JAVA_BIN" -jar "$APKSIGNER_JAR" verify "$apk_out" >/dev/null

OUT_DIR="${GITHUB_WORKSPACE:-$PWD}"
final_name="superhyperstore-webapk-${safe_slug}.apk"
cp "$apk_out" "$OUT_DIR/$final_name"

run_number="${GITHUB_RUN_NUMBER:-0}"
release_tag="webapk-${safe_slug}-${run_number}"

echo "Built $final_name ($(du -h "$OUT_DIR/$final_name" | cut -f1)) package=$pkg tag=$release_tag"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  {
    echo "apk_path=$OUT_DIR/$final_name"
    echo "apk_name=$final_name"
    echo "release_tag=$release_tag"
    echo "safe_slug=$safe_slug"
    echo "safe_name=$safe_name"
    echo "package_name=$pkg"
    echo "source_repo=$safe_repo"
  } >> "$GITHUB_OUTPUT"
fi
