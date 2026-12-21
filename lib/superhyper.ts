import type {
  AppArtifactType,
  RuntimeTrack,
  SurfaceMode,
} from "./types";

export const DEFAULT_REGISTRY_BASE_URL =
  "https://superhypersource.github.io/superhyperstore-registry";

export interface ArtifactDescriptor {
  type: AppArtifactType;
  label: string;
  extensions: string[];
  runtimePluginId: string | null;
  estimatedPluginMb: number;
  surfaceMode: SurfaceMode;
  description: string;
}

export const ARTIFACT_DESCRIPTORS: ArtifactDescriptor[] = [
  {
    type: "ANDROID_APK",
    label: "Android APK",
    extensions: ["apk"],
    runtimePluginId: null,
    estimatedPluginMb: 0,
    surfaceMode: "NATIVE_INSTALLER",
    description: "Native Android package routed to the system installer or Shizuku/Dhizuku.",
  },
  {
    type: "WEB_BUNDLE",
    label: "Web Bundle",
    extensions: ["html", "zip", "web"],
    runtimePluginId: null,
    estimatedPluginMb: 0,
    surfaceMode: "WEBVIEW_LOCALHOST",
    description: "Sandboxed HTML/JS/Capacitor web bundle hosted in a secure localhost frame.",
  },
  {
    type: "WASM_MODULE",
    label: "WebAssembly Module",
    extensions: ["wasm"],
    runtimePluginId: null,
    estimatedPluginMb: 0,
    surfaceMode: "WEBVIEW_LOCALHOST",
    description: "Portable WebAssembly module executed inside the browser sandbox.",
  },
  {
    type: "PYTHON_OR_SLM",
    label: "Python / Local SLM",
    extensions: ["py", "gguf", "onnx"],
    runtimePluginId: "runtime-proot-slm",
    estimatedPluginMb: 120,
    surfaceMode: "TERMINAL_UI",
    description: "Python scripts and quantized GGUF/ONNX weights routed via PRoot SLM plugin.",
  },
  {
    type: "LINUX_BINARY",
    label: "Linux Binary",
    extensions: ["appimage", "sh", "elf"],
    runtimePluginId: "runtime-proot-linux",
    estimatedPluginMb: 180,
    surfaceMode: "TERMINAL_UI",
    description: "Linux CLI and desktop binaries run inside the PRoot Linux compatibility layer.",
  },
  {
    type: "WINDOWS_EXE",
    label: "Windows Executable",
    extensions: ["exe", "msi"],
    runtimePluginId: "runtime-wine-box64",
    estimatedPluginMb: 650,
    surfaceMode: "X11_WAYLAND",
    description: "Windows x86/x64 apps bridged via Wine + Box64 with an X11/Wayland display.",
  },
  {
    type: "CLOUD_STREAM",
    label: "Cloud Stream",
    extensions: ["shscloud"],
    runtimePluginId: "runtime-webrtc",
    estimatedPluginMb: 50,
    surfaceMode: "REMOTE_STREAM",
    description: "Remote desktop/GPU app streamed through WebRTC with zero local install.",
  },
];

const RUNTIME_TRACKS: RuntimeTrack[] = [
  "native-android",
  "capacitor-web",
  "webview-only",
  "proot-linux",
  "local-slm",
  "wine-box64",
];

export function artifactTypeFromFileName(fileName: string): AppArtifactType {
  const clean = fileName.trim().toLowerCase();
  const ext = clean.includes(".") ? clean.split(".").pop() ?? "" : clean.replace(/^\./, "");
  const match = ARTIFACT_DESCRIPTORS.find((d) => d.extensions.includes(ext));
  return match?.type ?? "ANDROID_APK";
}

export function descriptorForArtifact(type: AppArtifactType): ArtifactDescriptor {
  return (
    ARTIFACT_DESCRIPTORS.find((d) => d.type === type) ?? ARTIFACT_DESCRIPTORS[0]
  );
}

export function runtimeTrackFromId(value?: string | null): RuntimeTrack {
  if (!value) return "native-android";
  const match = RUNTIME_TRACKS.find((t) => t === value);
  return match ?? "native-android";
}

export function runtimeTrackLabel(track: RuntimeTrack): string {
  switch (track) {
    case "native-android":
      return "Native Android";
    case "capacitor-web":
      return "Capacitor Web";
    case "webview-only":
      return "WebView Sandbox";
    case "proot-linux":
      return "PRoot Linux";
    case "local-slm":
      return "Local SLM";
    case "wine-box64":
      return "Wine + Box64";
  }
}

export interface RuntimeLaunchSpec {
  appId: string;
  title: string;
  version: string;
  artifactPath: string;
  artifactType: AppArtifactType;
  runtimeTrack: RuntimeTrack;
  entryUrl?: string | null;
}

export type RuntimeState =
  | { kind: "ready" }
  | { kind: "missing-plugin"; pluginId: string; estimatedSizeMb: number; surfaceMode: SurfaceMode }
  | { kind: "running"; surfaceMode: SurfaceMode; endpoint: string }
  | { kind: "native-handoff"; surfaceMode: SurfaceMode; downloadUrl: string | null }
  | { kind: "error"; message: string };

// Mirrors RuntimeHostActivity.isAllowedEndpoint()
export function isAllowedRuntimeEndpoint(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://127.0.0.1:") ||
    trimmed.startsWith("http://localhost:")
  );
}

export function resolveRuntimeLaunch(
  spec: RuntimeLaunchSpec,
  installedPlugins: Set<string> = new Set(),
): RuntimeState {
  const descriptor = descriptorForArtifact(spec.artifactType);

  if (descriptor.type === "ANDROID_APK") {
    return {
      kind: "native-handoff",
      surfaceMode: "NATIVE_INSTALLER",
      downloadUrl:
        spec.entryUrl && isAllowedRuntimeEndpoint(spec.entryUrl)
          ? spec.entryUrl
          : spec.artifactPath && isAllowedRuntimeEndpoint(spec.artifactPath)
            ? spec.artifactPath
            : null,
    };
  }

  if (
    descriptor.runtimePluginId &&
    !installedPlugins.has(descriptor.runtimePluginId)
  ) {
    return {
      kind: "missing-plugin",
      pluginId: descriptor.runtimePluginId,
      estimatedSizeMb: descriptor.estimatedPluginMb,
      surfaceMode: descriptor.surfaceMode,
    };
  }

  const candidateUrl = spec.entryUrl ?? spec.artifactPath;
  if (descriptor.surfaceMode === "WEBVIEW_LOCALHOST") {
    if (!candidateUrl || !isAllowedRuntimeEndpoint(candidateUrl)) {
      return {
        kind: "error",
        message: "Invalid or unsupported runtime endpoint. Only https:// and localhost origins are allowed.",
      };
    }
    return {
      kind: "running",
      surfaceMode: "WEBVIEW_LOCALHOST",
      endpoint: candidateUrl,
    };
  }

  return {
    kind: "running",
    surfaceMode: descriptor.surfaceMode,
    endpoint: candidateUrl || "",
  };
}
