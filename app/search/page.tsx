import React, { Suspense } from "react";
import { SearchView } from "@/components/SearchView";

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="shs-panel-flat h-40 animate-pulse" />}>
      <SearchView />
    </Suspense>
  );
}
