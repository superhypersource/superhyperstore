import type { Metadata } from "next";
import { OrgHubView } from "@/components/OrgHubView";

export const metadata: Metadata = {
  title: "superhypersource Organization Hub | SuperHyperStore",
  description:
    "Connected landing page for all superhypersource repositories, live GitHub releases, downloadable files, version tags, and quickstart setup.",
};

export default function OrgPage() {
  return <OrgHubView />;
}
