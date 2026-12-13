import React from "react";
import { ProductGridSkeleton } from "@/components/ui/Skeletons";

export default function CategoryLoading() {
  return (
    <div className="space-y-6">
      <div className="shimmer-block h-10 w-64 rounded-xl" />
      <div className="flex gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="shimmer-block h-9 w-28 rounded-full" />
        ))}
      </div>
      <ProductGridSkeleton count={8} />
    </div>
  );
}
