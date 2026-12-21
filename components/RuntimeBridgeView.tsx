"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Cpu, Shield } from "lucide-react";
import {
  ARTIFACT_DESCRIPTORS,
  artifactTypeFromFileName,
  descriptorForArtifact,
  isAllowedRuntimeEndpoint,
  resolveRuntimeLaunch,
} from "@/lib/superhyper";
import { useStore } from "@/lib/store-context";

export function RuntimeBridgeView() {
  const { installedRuntimePlugins, toggleRuntimePlugin } = useStore();
  const [sampleFile, setSampleFile] = useState("superhyper-model.gguf");
  const [sampleUrl, setSampleUrl] = useState(
    "https://superhypersource.github.io/superhyperstore-registry/",
  );

  const detectedType = artifactTypeFromFileName(sampleFile);
  const descriptor = descriptorForArtifact(detectedType);
  const urlAllowed = isAllowedRuntimeEndpoint(sampleUrl);
  const outcome = resolveRuntimeLaunch(
    {
      appId: "probe",
      title: sampleFile,
      version: "0.2.0",
      artifactPath: sampleUrl,
      artifactType: detectedType,
      runtimeTrack: "webview-only",
      entryUrl: sampleUrl,
    },
    new Set(installedRuntimePlugins),
  );

  const pluginIds = [
    { id: "runtime-proot-slm", label: "PRoot + Local SLM", sizeMb: 120 },
    { id: "runtime-proot-linux", label: "PRoot Linux", sizeMb: 180 },
    { id: "runtime-wine-box64", label: "Wine + Box64", sizeMb: 650 },
    { id: "runtime-webrtc", label: "WebRTC Cloud Stream", sizeMb: 50 },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl leading-tight">
          Universal Runtime Bridge
        </h1>
        <p className="text-sm max-w-2xl" style={{ color: "var(--fg-muted)" }}>
          Ported from AppArtifactType.kt and RuntimeHostActivity.kt. Test how artifacts route to native installers, sandboxed webviews, PRoot/SLM plugins, Wine/Box64, or WebRTC streams.
        </p>
      </div>

      {/* Interactive Router Tester */}
      <section className="komi-panel p-6 space-y-5">
        <h2 className="font-display text-xl">Artifact Route Tester</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="sample-file" className="text-xs font-semibold" style={{ color: "var(--fg-muted)" }}>
              Artifact filename or extension
            </label>
            <input
              id="sample-file"
              type="text"
              value={sampleFile}
              onChange={(e) => setSampleFile(e.target.value)}
              placeholder="e.g. app.apk, bundle.zip, model.gguf, tool.exe"
              className="komi-input w-full h-10 px-3 text-sm font-mono-code"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sample-url" className="text-xs font-semibold" style={{ color: "var(--fg-muted)" }}>
              Runtime endpoint URL (https:// or localhost only)
            </label>
            <input
              id="sample-url"
              type="text"
              value={sampleUrl}
              onChange={(e) => setSampleUrl(e.target.value)}
              placeholder="https://... or http://127.0.0.1:8080"
              className="komi-input w-full h-10 px-3 text-sm font-mono-code"
            />
          </div>
        </div>

        <div
          className="p-4 space-y-2 text-sm"
          style={{
            backgroundColor: "var(--surface-well)",
            border: "var(--border-chip) solid var(--outline-soft)",
            borderRadius: "var(--radius-control)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono-code font-bold flex items-center gap-2">
              <Cpu className="w-4 h-4" />
              <span>
                {detectedType} → {descriptor.surfaceMode}
              </span>
            </div>
            <div className="text-xs font-mono-code inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>{urlAllowed ? "Endpoint allowed" : "Endpoint blocked"}</span>
            </div>
          </div>

          <p style={{ color: "var(--fg-muted)" }}>{descriptor.description}</p>

          <div className="pt-2 border-t komi-divider text-xs font-mono-code flex items-center gap-2">
            {outcome.kind === "missing-plugin" ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5" style={{ color: "var(--primary)" }} />
                <span>
                  MissingPlugin({outcome.pluginId}, {outcome.estimatedSizeMb} MB)
                </span>
              </>
            ) : outcome.kind === "error" ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5" style={{ color: "var(--error)" }} />
                <span style={{ color: "var(--error)" }}>{outcome.message}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--primary)" }} />
                <span>
                  Route ready: {outcome.kind} ({descriptor.surfaceMode})
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Optional Runtime Plugins */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl">Pluggable Runtime Modules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pluginIds.map((p) => {
            const installed = installedRuntimePlugins.includes(p.id);
            return (
              <div key={p.id} className="komi-panel-flat p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="font-bold text-sm">{p.label}</div>
                  <div className="text-xs font-mono-code mt-0.5" style={{ color: "var(--fg-muted)" }}>
                    {p.id} · ~{p.sizeMb} MB
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleRuntimePlugin(p.id)}
                  className={`${
                    installed ? "komi-btn-primary" : "komi-btn-secondary"
                  } h-8 px-3 text-xs font-semibold cursor-pointer`}
                >
                  {installed ? "Marked installed" : "Simulate installed"}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Full Artifact Matrix */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl">Supported Artifact Types</h2>
        <div className="komi-panel-flat overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead style={{ backgroundColor: "var(--surface-well)" }}>
              <tr className="border-b komi-divider text-xs uppercase tracking-wider">
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Extensions</th>
                <th className="py-3 px-4">Surface Mode</th>
                <th className="py-3 px-4">Plugin</th>
              </tr>
            </thead>
            <tbody className="divide-y komi-divider">
              {ARTIFACT_DESCRIPTORS.map((d) => (
                <tr key={d.type}>
                  <td className="py-3 px-4 font-semibold whitespace-nowrap">{d.label}</td>
                  <td className="py-3 px-4 font-mono-code text-xs">
                    {d.extensions.map((e) => `.${e}`).join(", ")}
                  </td>
                  <td className="py-3 px-4 font-mono-code text-xs">{d.surfaceMode}</td>
                  <td className="py-3 px-4 font-mono-code text-xs" style={{ color: "var(--fg-muted)" }}>
                    {d.runtimePluginId
                      ? `${d.runtimePluginId} (${d.estimatedPluginMb} MB)`
                      : "Built-in"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
