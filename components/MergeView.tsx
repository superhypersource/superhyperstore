"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Layers,
  Plus,
  Trash2,
} from "lucide-react";
import { useStore } from "@/lib/store-context";
import {
  BUILD_MERGED_APK_WORKFLOW_YAML,
  BUNDLE_RUNTIME_OPTIONS,
  buildSuperHyperBundle,
  bundleRuntimeLabel,
  validateBundle,
  type BundleRuntime,
} from "@/lib/merge-workflow";

const QUICK_ADD_MODULES: Array<{
  repo: string;
  name: string;
  runtime: BundleRuntime;
  accepts: string;
  outputs: string;
}> = [
  {
    repo: "godotengine/godot",
    name: "Godot",
    runtime: "winlator-bridge",
    accepts: "project/*",
    outputs: "game/apk",
  },
  {
    repo: "rustdesk/rustdesk",
    name: "RustDesk",
    runtime: "remote-stream",
    accepts: "stream/rdp",
    outputs: "display/video",
  },
  {
    repo: "localsend/localsend",
    name: "LocalSend",
    runtime: "native-apk",
    accepts: "file/*",
    outputs: "file/*",
  },
  {
    repo: "superhypersource/superhyperstore",
    name: "SuperHyperStore",
    runtime: "native-apk",
    accepts: "app/manifest",
    outputs: "app/apk",
  },
  {
    repo: "superhypersource/superhyperstore-starter",
    name: "Starter Sample",
    runtime: "capacitor-webview",
    accepts: "text/plain",
    outputs: "text/plain",
  },
];

export function MergeView() {
  const {
    bundleModules,
    bundleAppName,
    bundleTarget,
    addBundleModule,
    updateBundleModule,
    removeBundleModule,
    setBundleAppName,
    setBundleTarget,
    isInBundle,
  } = useStore();

  const [newRepo, setNewRepo] = useState("");
  const [newName, setNewName] = useState("");
  const [newRuntime, setNewRuntime] = useState<BundleRuntime>("native-apk");
  const [newAccepts, setNewAccepts] = useState("text/plain");
  const [newOutputs, setNewOutputs] = useState("text/plain");
  const [addError, setAddError] = useState<string | null>(null);

  const [copiedBundle, setCopiedBundle] = useState(false);
  const [copiedYaml, setCopiedYaml] = useState(false);
  const [showYaml, setShowYaml] = useState(true);

  const bundle = useMemo(
    () => buildSuperHyperBundle(bundleAppName, bundleTarget, bundleModules),
    [bundleAppName, bundleTarget, bundleModules],
  );
  const validationErrors = useMemo(() => validateBundle(bundle), [bundle]);
  const bundleJson = useMemo(() => JSON.stringify(bundle, null, 2), [bundle]);

  const handleAddModule = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newRepo
      .trim()
      .replace(/^https?:\/\/github\.com\//i, "")
      .replace(/\.git$/i, "")
      .replace(/\/+$/, "");
    if (!/^[^/\s]+\/[^/\s]+$/.test(cleaned)) {
      setAddError("Use owner/repo format (e.g. localsend/localsend).");
      return;
    }
    setAddError(null);
    addBundleModule({
      repo: cleaned,
      name: newName.trim() || cleaned.split("/")[1],
      runtime: newRuntime,
      accepts: newAccepts.trim() || "any",
      outputs: newOutputs.trim() || "any",
    });
    setNewRepo("");
    setNewName("");
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async (text: string, kind: "bundle" | "yaml") => {
    try {
      await navigator.clipboard.writeText(text);
      if (kind === "bundle") {
        setCopiedBundle(true);
        setTimeout(() => setCopiedBundle(false), 1800);
      } else {
        setCopiedYaml(true);
        setTimeout(() => setCopiedYaml(false), 1800);
      }
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
          <span className="komi-stamp px-2 py-0.5 text-[11px]">
            <span>superhyper.bundle/v1</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>Android Shell APK Builder</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl leading-tight">
          MERGE <span style={{ color: "var(--primary)" }}>SUPER-APP</span> BUNDLE
        </h1>
        <p className="text-sm max-w-3xl leading-relaxed" style={{ color: "var(--fg-muted)" }}>
          Combine 2 or more open-source modules into a <span className="font-mono-code">superhyper.json</span> bundle and export the GitHub Actions workflow (<span className="font-mono-code">.github/workflows/build-merged-apk.yml</span>) that builds one installable Android shell APK.
        </p>
      </section>

      {/* Honest Scope Callout */}
      <section
        className="komi-panel-flat p-4 text-xs sm:text-sm leading-relaxed"
        style={{ backgroundColor: "var(--surface-well)" }}
      >
        <strong className="uppercase tracking-wide font-display text-sm mr-2" style={{ color: "var(--primary)" }}>
          Honest scope:
        </strong>
        <span style={{ color: "var(--fg)" }}>
          This builds one installable Android shell APK that embeds your <span className="font-mono-code">superhyper.json</span> bundle and launches each module by its runtime (<span className="font-mono-code">native-apk</span>, <span className="font-mono-code">capacitor-webview</span>, <span className="font-mono-code">winlator-bridge</span>, <span className="font-mono-code">remote-stream</span>). It does not merge native binaries of separate apps into a single codebase.
        </span>
      </section>

      {/* Bundle Metadata + Export */}
      <section className="komi-panel p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="bundle-name" className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
              Merged App Name
            </label>
            <input
              id="bundle-name"
              type="text"
              value={bundleAppName}
              onChange={(e) => setBundleAppName(e.target.value)}
              placeholder="MySuperApp"
              className="komi-input w-full h-10 px-3 text-sm font-semibold"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bundle-target" className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
              Target Shell
            </label>
            <select
              id="bundle-target"
              value={bundleTarget}
              onChange={(e) => setBundleTarget(e.target.value)}
              className="komi-input w-full h-10 px-3 text-sm font-semibold cursor-pointer"
            >
              <option value="android-shell">android-shell (Gradle APK)</option>
              <option value="capacitor-web">capacitor-web (WebView / TWA)</option>
              <option value="winlator-bridge">winlator-bridge (Box64 / Wine)</option>
              <option value="remote-stream">remote-stream (RustDesk)</option>
            </select>
          </div>
        </div>

        {/* Validation status */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3" style={{ borderTop: "1.5px dashed var(--divider)" }}>
          <div className="text-xs font-mono-code flex items-center gap-2">
            {validationErrors.length === 0 ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: "var(--primary)" }} />
                <span>
                  Bundle valid · {bundleModules.length} modules ready to export
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0" style={{ color: "var(--error)" }} />
                <span style={{ color: "var(--error)" }}>{validationErrors[0]}</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={validationErrors.length > 0}
              onClick={() =>
                downloadFile(
                  bundleJson,
                  "superhyper.json",
                  "application/json",
                )
              }
              className="komi-btn-primary h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export superhyper.json</span>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadFile(
                  BUILD_MERGED_APK_WORKFLOW_YAML,
                  "build-merged-apk.yml",
                  "text/yaml",
                )
              }
              className="komi-btn-secondary h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>Download Workflow YAML</span>
            </button>
          </div>
        </div>
      </section>

      {/* Connector Pipeline Preview */}
      {bundleModules.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="font-display text-xl">Module Chain</h2>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {bundleModules.map((m, idx) => (
              <React.Fragment key={m.id}>
                <div className="komi-panel-flat px-3.5 py-2.5 shrink-0 min-w-[160px]">
                  <div className="font-display text-sm leading-tight truncate">{m.name}</div>
                  <div className="text-[11px] font-mono-code mt-0.5 truncate" style={{ color: "var(--fg-muted)" }}>
                    {m.accepts} → {m.outputs}
                  </div>
                </div>
                {idx < bundleModules.length - 1 && (
                  <ArrowRight className="w-4 h-4 shrink-0" style={{ color: "var(--primary)" }} />
                )}
              </React.Fragment>
            ))}
          </div>
        </section>
      )}

      {/* Active Modules Editor */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-2xl">
            Modules ({bundleModules.length})
          </h2>
          <span className="text-xs font-mono-code" style={{ color: "var(--fg-muted)" }}>
            Minimum 2 required by workflow
          </span>
        </div>

        {bundleModules.length === 0 ? (
          <div className="komi-panel-flat p-8 text-center text-sm space-y-2" style={{ color: "var(--fg-muted)" }}>
            <Layers className="w-6 h-6 mx-auto opacity-60" />
            <p>No modules in your bundle yet. Add one below or click the layers icon on any app card.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {bundleModules.map((mod) => (
              <div key={mod.id} className="komi-panel-flat p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-display text-lg leading-tight truncate">
                      {mod.name}
                    </div>
                    <div className="text-xs font-mono-code truncate" style={{ color: "var(--fg-muted)" }}>
                      {mod.repo} · {bundleRuntimeLabel(mod.runtime)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeBundleModule(mod.id)}
                    aria-label={`Remove ${mod.name}`}
                    className="komi-btn-secondary h-8 px-2.5 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2" style={{ borderTop: "1.5px dashed var(--divider)" }}>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                      Runtime
                    </label>
                    <select
                      value={mod.runtime}
                      onChange={(e) =>
                        updateBundleModule(mod.id, {
                          runtime: e.target.value as BundleRuntime,
                        })
                      }
                      className="komi-input w-full h-9 px-2.5 text-xs font-semibold cursor-pointer"
                    >
                      {BUNDLE_RUNTIME_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                      Accepts
                    </label>
                    <input
                      type="text"
                      value={mod.accepts}
                      onChange={(e) =>
                        updateBundleModule(mod.id, { accepts: e.target.value })
                      }
                      className="komi-input w-full h-9 px-2.5 text-xs font-mono-code"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                      Outputs
                    </label>
                    <input
                      type="text"
                      value={mod.outputs}
                      onChange={(e) =>
                        updateBundleModule(mod.id, { outputs: e.target.value })
                      }
                      className="komi-input w-full h-9 px-2.5 text-xs font-mono-code"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add Custom Module + Quick Add */}
      <section className="komi-panel-flat p-5 space-y-4">
        <h2 className="font-display text-xl">Add Module</h2>
        <form onSubmit={handleAddModule} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            value={newRepo}
            onChange={(e) => setNewRepo(e.target.value)}
            placeholder="owner/repo"
            className="komi-input h-9 px-3 text-xs font-mono-code lg:col-span-2"
          />
          <select
            value={newRuntime}
            onChange={(e) => setNewRuntime(e.target.value as BundleRuntime)}
            className="komi-input h-9 px-2.5 text-xs font-semibold cursor-pointer"
          >
            {BUNDLE_RUNTIME_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newAccepts}
            onChange={(e) => setNewAccepts(e.target.value)}
            placeholder="accepts"
            className="komi-input h-9 px-3 text-xs font-mono-code"
          />
          <button
            type="submit"
            className="komi-btn-primary h-9 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>
        {addError && (
          <p className="text-xs" style={{ color: "var(--error)" }}>
            {addError}
          </p>
        )}

        <div className="pt-3 space-y-2" style={{ borderTop: "1.5px dashed var(--divider)" }}>
          <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            Quick add popular modules
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_ADD_MODULES.map((q) => {
              const added = isInBundle(q.repo);
              return (
                <button
                  key={q.repo}
                  type="button"
                  disabled={added}
                  onClick={() => addBundleModule(q)}
                  className="komi-btn-secondary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {added ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                  <span>{q.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Usage Steps */}
      <section className="komi-panel-flat p-5 space-y-3">
        <h2 className="font-display text-xl">4-Step GitHub Actions Build</h2>
        <ol className="list-decimal pl-5 text-sm space-y-1.5" style={{ color: "var(--fg-muted)" }}>
          <li>Export <span className="font-mono-code" style={{ color: "var(--fg)" }}>superhyper.json</span> using the button above.</li>
          <li>Commit it to your GitHub repo root as <span className="font-mono-code" style={{ color: "var(--fg)" }}>superhyper.json</span> (or <span className="font-mono-code">*-superhyper.json</span>).</li>
          <li>Save the workflow file below at <span className="font-mono-code" style={{ color: "var(--fg)" }}>.github/workflows/build-merged-apk.yml</span>.</li>
          <li>Run it from the Actions tab, or push a tag like <span className="font-mono-code" style={{ color: "var(--fg)" }}>v1.0.0</span> to publish a signed Release APK.</li>
        </ol>
      </section>

      {/* Live Previews */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="komi-panel-flat p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-lg">superhyper.json</div>
            <button
              type="button"
              onClick={() => handleCopy(bundleJson, "bundle")}
              className="komi-btn-secondary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedBundle ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedBundle ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <pre
            className="p-3 text-xs font-mono-code overflow-x-auto max-h-80"
            style={{
              backgroundColor: "var(--surface-well)",
              border: "var(--border-chip) solid var(--outline-soft)",
              borderRadius: "var(--radius-control)",
            }}
          >
            {bundleJson}
          </pre>
        </div>

        <div className="komi-panel-flat p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-lg">build-merged-apk.yml</div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowYaml((v) => !v)}
                className="text-xs font-semibold hover:underline cursor-pointer"
                style={{ color: "var(--fg-muted)" }}
              >
                {showYaml ? "Collapse" : "Expand"}
              </button>
              <button
                type="button"
                onClick={() => handleCopy(BUILD_MERGED_APK_WORKFLOW_YAML, "yaml")}
                className="komi-btn-secondary h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedYaml ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedYaml ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>
          {showYaml && (
            <pre
              className="p-3 text-xs font-mono-code overflow-x-auto max-h-80"
              style={{
                backgroundColor: "var(--surface-well)",
                border: "var(--border-chip) solid var(--outline-soft)",
                borderRadius: "var(--radius-control)",
              }}
            >
              {BUILD_MERGED_APK_WORKFLOW_YAML}
            </pre>
          )}
        </div>
      </section>
    </div>
  );
}
