import React from "react";

export default function Loading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-52 shimmer-block rounded-xl" />
          <div className="h-4 w-72 shimmer-block rounded-lg" />
        </div>
        <div className="h-10 w-36 shimmer-block rounded-xl" />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col overflow-hidden rounded-2xl border border-outline bg-surface p-2.5"
          >
            <div className="aspect-4/3 w-full shimmer-block rounded-xl" />
            <div className="space-y-2.5 p-2 pt-3">
              <div className="h-3 w-20 shimmer-block rounded-md" />
              <div className="h-4 w-full shimmer-block rounded-md" />
              <div className="h-4 w-2/3 shimmer-block rounded-md" />
              <div className="h-10 w-full shimmer-block rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
