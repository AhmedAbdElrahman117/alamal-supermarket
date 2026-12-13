import React from "react";

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border border-outline bg-surface p-3"
        >
          <div className="shimmer-block aspect-4/3 w-full rounded-xl" />
          <div className="mt-4 space-y-2.5">
            <div className="shimmer-block h-3.5 w-20 rounded-full" />
            <div className="shimmer-block h-5 w-4/5 rounded-lg" />
            <div className="shimmer-block h-4 w-1/2 rounded-lg" />
            <div className="mt-4 flex gap-2 pt-2">
              <div className="shimmer-block h-10 flex-1 rounded-xl" />
              <div className="shimmer-block h-10 w-24 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
