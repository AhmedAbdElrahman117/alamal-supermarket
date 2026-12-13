import React from "react";

export default function ProductLoading() {
  return (
    <div className="grid grid-cols-1 gap-8 rounded-3xl border border-outline bg-surface p-8 lg:grid-cols-12">
      <div className="shimmer-block aspect-4/3 rounded-2xl lg:col-span-6" />
      <div className="space-y-4 lg:col-span-6">
        <div className="shimmer-block h-6 w-40 rounded-full" />
        <div className="shimmer-block h-10 w-3/4 rounded-xl" />
        <div className="shimmer-block h-16 w-full rounded-xl" />
        <div className="shimmer-block h-24 w-full rounded-xl" />
        <div className="shimmer-block h-12 w-full rounded-xl" />
      </div>
    </div>
  );
}
