import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="shs-panel p-8 sm:p-12 text-center space-y-5 max-w-xl mx-auto my-8">
      <div
        className="w-14 h-14 mx-auto flex items-center justify-center"
        style={{
          backgroundColor: "var(--primary-soft)",
          color: "var(--primary)",
          borderRadius: "14px",
        }}
      >
        <Compass className="w-7 h-7" />
      </div>
      <div className="space-y-1.5">
        <div className="text-xs font-mono-code font-semibold uppercase tracking-wider" style={{ color: "var(--primary)" }}>
          404
        </div>
        <h1 className="font-display text-3xl">Page not found</h1>
        <p className="text-sm" style={{ color: "var(--fg-muted)" }}>
          This route does not exist in SuperHyperStore. Head back to Explore or open the superhypersource Org Hub.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/"
          className="shs-btn-primary h-10 px-4 text-xs font-semibold inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Explore</span>
        </Link>
        <Link
          href="/org"
          className="shs-btn-secondary h-10 px-4 text-xs font-semibold inline-flex items-center gap-2"
        >
          <span>Open Org Hub</span>
        </Link>
      </div>
    </div>
  );
}
