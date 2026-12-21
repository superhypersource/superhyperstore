"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  X,
} from "lucide-react";
import type { SuperHyperAppManifest } from "@/lib/types";
import {
  artifactTypeFromFileName,
  descriptorForArtifact,
  resolveRuntimeLaunch,
  runtimeTrackLabel,
} from "@/lib/superhyper";
import { useStore } from "@/lib/store-context";

export function RuntimeBridgeModal({
  app,
  onClose,
}: {
  app: SuperHyperAppManifest | null;
  onClose: () => void;
}) {
  const { installedRuntimePlugins, toggleRuntimePlugin } = useStore();

  if (!app) return null;

  const artifactType = artifactTypeFromFileName(app.downloadUrl || app.artifactType);
  const descriptor = descriptorForArtifact(artifactType);
  const launchState = resolveRuntimeLaunch(
    {
      appId: app.packageId,
      title: app.name,
      version: app.version,
      artifactPath: app.downloadUrl || "",
      artifactType,
      runtimeTrack: app.runtimeTrack,
      entryUrl: app.downloadUrl || null,
    },
    new Set(installedRuntimePlugins),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.58)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="runtime-modal-title"
      onClick={onClose}
    >
      <div
        className="komi-panel w-full max-w-xl max-h-[88vh] overflow-y-auto p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
              Universal Runtime Bridge · {descriptor.surfaceMode}
            </div>
            <h2 id="runtime-modal-title" className="font-display text-2xl leading-tight">
              {app.name}
            </h2>
            <p className="text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
              {app.packageId} · v{app.version} · {runtimeTrackLabel(app.runtimeTrack)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close runtime dialog"
            className="w-8 h-8 inline-flex items-center justify-center cursor-pointer shrink-0 hover:opacity-75"
            style={{ color: "var(--fg)" }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          className="p-4 space-y-2 text-sm"
          style={{
            backgroundColor: "var(--surface-well)",
            border: "var(--border-chip) solid var(--outline-soft)",
            borderRadius: "var(--radius-control)",
          }}
        >
          <div className="font-semibold flex items-center gap-2">
            <Cpu className="w-4 h-4" />
            <span>{descriptor.label}</span>
          </div>
          <p style={{ color: "var(--fg-muted)" }}>{descriptor.description}</p>
        </div>

        {launchState.kind === "native-handoff" && (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 text-sm">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
              <span>
                Web browsers cannot execute Android APK installers directly. Download the verified APK artifact to install on Android (via system installer, Shizuku, or Dhizuku).
              </span>
            </div>
            {launchState.downloadUrl && (
              <a
                href={launchState.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="komi-btn-primary h-10 px-4 inline-flex items-center gap-2 text-sm font-semibold"
              >
                <Download className="w-4 h-4" />
                <span>Download APK Release</span>
              </a>
            )}
          </div>
        )}

        {launchState.kind === "missing-plugin" && (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
              <span>
                Requires optional runtime plugin <strong>{launchState.pluginId}</strong> (~{launchState.estimatedSizeMb} MB on Android). Native PRoot/Wine execution is unavailable in a browser sandbox.
              </span>
            </div>
            <button
              type="button"
              onClick={() => toggleRuntimePlugin(launchState.pluginId)}
              className="komi-btn-secondary h-9 px-3.5 text-xs font-semibold cursor-pointer"
            >
              Mark plugin as available locally
            </button>
          </div>
        )}

        {launchState.kind === "running" && (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 text-sm">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
              <span>
                Endpoint passed the runtime URL guard (https:// or localhost only). Surface mode: {launchState.surfaceMode}.
              </span>
            </div>
            {launchState.surfaceMode === "WEBVIEW_LOCALHOST" && launchState.endpoint && (
              <div className="space-y-2">
                <iframe
                  src={launchState.endpoint}
                  title={app.name}
                  sandbox="allow-scripts allow-forms allow-same-origin"
                  className="w-full h-72"
                  style={{
                    border: "var(--border-chip) solid var(--outline)",
                    borderRadius: "var(--radius-control)",
                    backgroundColor: "var(--surface)",
                  }}
                />
                <a
                  href={launchState.endpoint}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                  style={{ color: "var(--primary)" }}
                >
                  <span>Open in new tab</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>
        )}

        {launchState.kind === "error" && (
          <div className="text-sm" style={{ color: "var(--error)" }}>
            {launchState.message}
          </div>
        )}

        {app.sha256 && (
          <div className="pt-3 border-t komi-divider text-xs font-mono-code break-all" style={{ color: "var(--fg-muted)" }}>
            SHA-256: {app.sha256}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="komi-btn-secondary h-9 px-4 text-sm font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
