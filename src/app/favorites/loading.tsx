import React from "react";
import { ProductGridSkeleton } from "@/components/ui/Skeletons";

export default function FavoritesLoading() {
  return (
    <div className="space-y-6">
      <div className="shimmer-block h-10 w-60 rounded-xl" />
      <ProductGridSkeleton count={4} />
    </div>
  );
}
