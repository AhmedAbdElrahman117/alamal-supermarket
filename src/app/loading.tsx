import React from "react";
import { ProductGridSkeleton } from "@/components/ui/Skeletons";

export default function GlobalLoading() {
  return (
    <div className="space-y-8">
      <div className="shimmer-block h-44 w-full rounded-2xl" />
      <ProductGridSkeleton count={8} />
    </div>
  );
}
