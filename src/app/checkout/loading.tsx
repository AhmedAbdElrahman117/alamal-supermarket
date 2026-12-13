import React from "react";

export default function CheckoutLoading() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <div className="shimmer-block h-64 rounded-2xl" />
        <div className="shimmer-block h-80 rounded-2xl" />
      </div>
      <div className="shimmer-block h-96 rounded-2xl lg:col-span-4" />
    </div>
  );
}
