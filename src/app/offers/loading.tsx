import React from "react";
import { ProductGridSkeleton } from "@/components/ui/Skeletons";

export default function OffersLoading() {
  return (
    <div className="space-y-8">
      <div className="shimmer-block h-10 w-72 rounded-xl" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="shimmer-block h-64 rounded-2xl" />
        <div className="shimmer-block h-64 rounded-2xl" />
      </div>
      <ProductGridSkeleton count={4} />
    </div>
  );
}
