"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-outline bg-surface p-8 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-tint text-danger">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="font-display text-2xl font-bold text-ink">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted">
        {error?.message || "We could not load this page right now. Please try again."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-105"
      >
        Try Again
      </button>
    </section>
  );
}
