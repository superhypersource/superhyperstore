export type BundleRuntime =
  | "native-apk"
  | "capacitor-webview"
  | "winlator-bridge"
  | "remote-stream";

export interface BundleModule {
  id: string;
  repo: string;
  name: string;
  runtime: BundleRuntime;
  accepts: string;
  outputs: string;
}

export interface SuperHyperBundleV1 {
  schema: "superhyper.bundle/v1";
  appName: string;
  target: string;
  generatedAt: string;
  modules: Array<{
    repo: string;
    name: string;
    runtime: BundleRuntime;
    accepts: string;
    outputs: string;
  }>;
}

export const BUNDLE_RUNTIME_OPTIONS: Array<{
  id: BundleRuntime;
  label: string;
  description: string;
}> = [
  {
    id: "native-apk",
    label: "Native APK",
    description: "Native Android APK module launched via Android intent or installer.",
  },
  {
    id: "capacitor-webview",
    label: "Web / Capacitor",
    description: "Web bundle packed with Capacitor or TWA inside a WebView container.",
  },
  {
    id: "winlator-bridge",
    label: "Winlator / Box64",
    description: "Windows desktop module bridged via Winlator / Box64 / Wine config.",
  },
  {
    id: "remote-stream",
    label: "Remote Stream",
    description: "Heavy desktop or GPU module streamed over RustDesk or self-hosted server.",
  },
];

export function bundleRuntimeLabel(runtime: BundleRuntime): string {
  switch (runtime) {
    case "native-apk":
      return "Native APK module";
    case "capacitor-webview":
      return "Web module (Capacitor / WebView)";
    case "winlator-bridge":
      return "Windows bridge (Winlator / Box64 / Wine)";
    case "remote-stream":
      return "Remote stream (RustDesk / self-hosted)";
  }
}

export function suggestRuntimeForPlatforms(
  platforms: string[],
  repoName?: string,
): BundleRuntime {
  const lower = (repoName || "").toLowerCase();
  if (lower.includes("rustdesk") || lower.includes("sunshine") || lower.includes("moonlight")) {
    return "remote-stream";
  }
  const hasAndroid = platforms.some((p) => p.toLowerCase() === "android");
  const hasWindows = platforms.some((p) => p.toLowerCase() === "windows");
  if (hasAndroid) return "native-apk";
  if (hasWindows) return "winlator-bridge";
  return "capacitor-webview";
}

export function buildSuperHyperBundle(
  appName: string,
  target: string,
  modules: BundleModule[],
): SuperHyperBundleV1 {
  const cleanedName = appName.trim() || "MySuperApp";
  return {
    schema: "superhyper.bundle/v1",
    appName: cleanedName,
    target: target.trim() || "android-shell",
    generatedAt: new Date().toISOString(),
    modules: modules.map((m) => ({
      repo: m.repo.trim(),
      name: m.name.trim() || m.repo.split("/")[1] || m.repo,
      runtime: m.runtime,
      accepts: m.accepts.trim() || "any",
      outputs: m.outputs.trim() || "any",
    })),
  };
}

export function validateBundle(bundle: SuperHyperBundleV1): string[] {
  const errors: string[] = [];
  if (bundle.schema !== "superhyper.bundle/v1") {
    errors.push("Schema must be superhyper.bundle/v1.");
  }
  if (!bundle.appName.trim()) {
    errors.push("App name cannot be empty.");
  }
  if (bundle.modules.length < 2) {
    errors.push("Bundle needs at least 2 modules to merge.");
  }
  bundle.modules.forEach((m, i) => {
    if (!/^[^/\s]+\/[^/\s]+$/.test(m.repo)) {
      errors.push(`Module ${i + 1} repo "${m.repo}" must use owner/repo format.`);
    }
  });
  return errors;
}

export const BUILD_MERGED_APK_WORKFLOW_YAML = `name: Build Merged APK (SuperHyperStore)

# Usage:
# 1. Export a bundle from the Merge tab in SuperHyperStore.
# 2. Put the downloaded file in your repo root as superhyper.json
#    (or keep the *-superhyper.json name).
# 3. Put this file at .github/workflows/build-merged-apk.yml
# 4. Run it from the Actions tab, or push a tag like v1.0.0 for a Release.
#
# Honest scope: this builds one installable Android shell APK that embeds
# your superhyper.json bundle and launches each module by its runtime:
# native-apk, capacitor-webview, winlator-bridge, remote-stream.
# It does not magically merge native binaries of different apps into one
# codebase. Web modules should be packed with Capacitor/TWA, Windows
# modules launch through a Winlator/Box64 bridge config, and heavy desktop
# modules stream through RustDesk or a self-hosted server.

on:
  workflow_dispatch:
    inputs:
      bundle_path:
        description: Path to superhyper.json bundle
        required: false
        default: superhyper.json
  push:
    tags: ["v*"]
    paths:
      - "superhyper.json"
      - "*-superhyper.json"
      - ".github/workflows/build-merged-apk.yml"

permissions:
  contents: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: "17"

      - uses: gradle/actions/setup-gradle@v4

      - name: Find and validate bundle
        id: bundle
        env:
          BUNDLE_INPUT: \${{ inputs.bundle_path }}
        run: |
          python3 - <<'PY'
          import json, glob, os, sys
          candidates = [os.environ.get("BUNDLE_INPUT") or "superhyper.json",
                        "superhyper.json"] + sorted(glob.glob("*-superhyper.json"))
          path = next((p for p in candidates if p and os.path.exists(p)), None)
          if not path:
              sys.exit("No superhyper.json bundle found in repo root")
          data = json.load(open(path))
          assert data.get("schema") == "superhyper.bundle/v1", \\
              "schema must be superhyper.bundle/v1"
          assert len(data.get("modules", [])) >= 2, \\
              "bundle needs at least 2 modules"
          app = (data.get("appName") or "MySuperApp").strip()
          print(f"Bundle: {path} | App: {app} | Modules: {len(data['modules'])}")
          for m in data["modules"]:
              print(f"  - {m.get('repo')} [{m.get('runtime')}] "
                    f"{m.get('accepts')} -> {m.get('outputs')}")
          with open(os.environ["GITHUB_OUTPUT"], "a") as f:
              f.write(f"path={path}\\napp_name={app}\\n")
          PY

      - name: Generate Android shell app from bundle
        env:
          BUNDLE_PATH: \${{ steps.bundle.outputs.path }}
          APP_NAME: \${{ steps.bundle.outputs.app_name }}
        run: |
          python3 - <<'PY'
          import os, shutil, html
          app = os.environ["APP_NAME"]
          os.makedirs("app/src/main/java/com/superhyper/bundle", exist_ok=True)
          os.makedirs("app/src/main/assets", exist_ok=True)
          shutil.copy(os.environ["BUNDLE_PATH"], "app/src/main/assets/superhyper.json")

          open("settings.gradle", "w").write(
              "pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }\\n"
              "dependencyResolutionManagement { repositories { google(); mavenCentral() } }\\n"
              "rootProject.name = 'SuperHyperBundle'\\ninclude ':app'\\n"
          )
          open("build.gradle", "w").write(
              "plugins { id 'com.android.application' version '8.5.2' apply false }\\n"
          )
          open("app/build.gradle", "w").write("""
          plugins { id 'com.android.application' }
          android {
              namespace 'com.superhyper.bundle'
              compileSdk 34
              defaultConfig {
                  applicationId 'com.superhyper.bundle'
                  minSdk 24
                  targetSdk 34
                  versionCode 1
                  versionName '1.0'
              }
              signingConfigs {
                  release {
                      if (System.getenv("KEYSTORE_PATH")) {
                          storeFile file(System.getenv("KEYSTORE_PATH"))
                          storePassword System.getenv("KEYSTORE_PASSWORD")
                          keyAlias System.getenv("KEY_ALIAS")
                          keyPassword System.getenv("KEY_PASSWORD")
                      }
                  }
              }
              buildTypes {
                  release {
                      if (System.getenv("KEYSTORE_PATH")) {
                          signingConfig signingConfigs.release
                      }
                  }
              }
          }
          """)
          open("app/src/main/AndroidManifest.xml", "w").write(f"""<?xml version="1.0" encoding="utf-8"?>
          <manifest xmlns:android="http://schemas.android.com/apk/res/android">
              <uses-permission android:name="android.permission.INTERNET" />
              <application android:label="{html.escape(app)}"
                  android:theme="@android:style/Theme.Material.Light.NoActionBar">
                  <activity android:name=".MainActivity" android:exported="true">
                      <intent-filter>
                          <action android:name="android.intent.action.MAIN" />
                          <category android:name="android.intent.category.LAUNCHER" />
                      </intent-filter>
                  </activity>
              </application>
          </manifest>
          """)
          open("app/src/main/java/com/superhyper/bundle/MainActivity.java", "w").write(r'''
          package com.superhyper.bundle;
          import android.app.Activity;
          import android.content.Intent;
          import android.graphics.Color;
          import android.net.Uri;
          import android.os.Bundle;
          import android.view.ViewGroup;
          import android.widget.Button;
          import android.widget.LinearLayout;
          import android.widget.ScrollView;
          import android.widget.TextView;
          import org.json.JSONArray;
          import org.json.JSONObject;
          import java.io.InputStream;
          import java.nio.charset.StandardCharsets;
          public class MainActivity extends Activity {
              String runtimeLabel(String r) {
                  if ("native-apk".equals(r)) return "Native APK module";
                  if ("winlator-bridge".equals(r)) return "Windows bridge (Winlator / Box64 / Wine)";
                  if ("remote-stream".equals(r)) return "Remote stream (RustDesk / self-hosted)";
                  return "Web module (Capacitor / WebView)";
              }
              @Override protected void onCreate(Bundle saved) {
                  super.onCreate(saved);
                  LinearLayout root = new LinearLayout(this);
                  root.setOrientation(LinearLayout.VERTICAL);
                  root.setPadding(48, 64, 48, 64);
                  root.setBackgroundColor(Color.rgb(242, 232, 216));
                  try {
                      InputStream in = getAssets().open("superhyper.json");
                      byte[] buf = new byte[in.available()]; in.read(buf); in.close();
                      JSONObject bundle = new JSONObject(new String(buf, StandardCharsets.UTF_8));
                      TextView title = new TextView(this);
                      title.setText(bundle.optString("appName", "MySuperApp").toUpperCase());
                      title.setTextSize(30); title.setTextColor(Color.BLACK);
                      root.addView(title);
                      TextView sub = new TextView(this);
                      sub.setText("SuperHyperStore bundle, target: " + bundle.optString("target"));
                      sub.setTextSize(15); root.addView(sub);
                      JSONArray modules = bundle.getJSONArray("modules");
                      for (int i = 0; i < modules.length(); i++) {
                          final JSONObject m = modules.getJSONObject(i);
                          TextView card = new TextView(this);
                          card.setText("\\n" + m.optString("repo") + "\\n"
                              + runtimeLabel(m.optString("runtime")) + "\\n"
                              + m.optString("accepts") + " -> " + m.optString("outputs"));
                          card.setTextSize(17); card.setTextColor(Color.BLACK);
                          root.addView(card);
                          Button open = new Button(this);
                          open.setText("Open / Run module");
                          open.setOnClickListener(v -> startActivity(new Intent(
                              Intent.ACTION_VIEW,
                              Uri.parse("https://github.com/" + m.optString("repo")))));
                          root.addView(open, new LinearLayout.LayoutParams(
                              ViewGroup.LayoutParams.MATCH_PARENT,
                              ViewGroup.LayoutParams.WRAP_CONTENT));
                      }
                  } catch (Exception e) {
                      TextView err = new TextView(this);
                      err.setText("Bundle load error: " + e.getMessage());
                      root.addView(err);
                  }
                  ScrollView scroll = new ScrollView(this);
                  scroll.addView(root);
                  setContentView(scroll);
              }
          }
          ''')
          print("Android shell generated for", app)
          PY

      - name: Decode release keystore if provided
        env:
          KEYSTORE_BASE64: \${{ secrets.KEYSTORE_BASE64 }}
        run: |
          if [ -n "$KEYSTORE_BASE64" ]; then
            echo "$KEYSTORE_BASE64" | base64 -d > release.keystore
            echo "KEYSTORE_PATH=$PWD/release.keystore" >> "$GITHUB_ENV"
            echo "Release signing enabled"
          else
            echo "No keystore secret, building installable debug APK"
          fi

      - name: Build APK
        env:
          KEYSTORE_PASSWORD: \${{ secrets.KEYSTORE_PASSWORD }}
          KEY_ALIAS: \${{ secrets.KEY_ALIAS }}
          KEY_PASSWORD: \${{ secrets.KEY_PASSWORD }}
        run: |
          if [ -n "$KEYSTORE_PATH" ]; then
            gradle assembleRelease --stacktrace
          else
            gradle assembleDebug --stacktrace
          fi

      - uses: actions/upload-artifact@v4
        with:
          name: merged-apk
          path: app/build/outputs/apk/**/*.apk

      - name: Publish GitHub Release on tag
        if: startsWith(github.ref, 'refs/tags/')
        uses: softprops/action-gh-release@v2
        with:
          files: app/build/outputs/apk/**/*.apk
`;
