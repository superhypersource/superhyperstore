import type { Metadata } from "next";
import { AlmStudioView } from "@/components/AlmStudioView";

export const metadata: Metadata = {
  title: "ALM Control Plane — SuperHyperStore",
  description:
    "Unified Autonomous ALM control plane connecting superhypersource and 1nsharma-labs with live GitHub discovery, exportable ALM-MANIFEST.json, alm-loop.yml, AGENT.md, and local-first SLM router config.",
};

export default function AlmPage() {
  return <AlmStudioView />;
}
