import React, { Suspense } from "react";
import { RepoDetailsView } from "@/components/RepoDetailsView";

export default async function RepoDetailPage({
  params,
}: {
  params: Promise<{ owner: string; repo: string }>;
}) {
  const { owner, repo } = await params;
  return (
    <Suspense fallback={<div className="komi-panel-flat h-64 animate-pulse" />}>
      <RepoDetailsView
        owner={decodeURIComponent(owner)}
        repoName={decodeURIComponent(repo)}
      />
    </Suspense>
  );
}
