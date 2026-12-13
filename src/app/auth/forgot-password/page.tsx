"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Loader2, Mail } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLocale } from "@/providers/AppProviders";

export default function ForgotPasswordPage() {
  const { t } = useLocale();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setSent(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCardShell
      icon={<KeyRound className="h-6 w-6" />}
      title={t.forgotTitle}
      subtitle={t.forgotSubtitle}
    >
      <Link
        href="/auth/login"
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-brand-strong"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t.signInLink}</span>
      </Link>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.emailLabel}
          </label>
          <input
            id="forgot-email"
            type="email"
            dir="auto"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.emailPlaceholder}
            className="glow-input w-full rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none"
          />
        </div>

        {errorMsg && (
          <p role="alert" className="rounded-xl bg-danger-tint/60 px-3.5 py-2.5 text-xs font-semibold text-danger">
            {errorMsg}
          </p>
        )}

        {sent && (
          <p role="status" className="rounded-xl bg-success-tint px-3.5 py-2.5 text-xs font-semibold text-success">
            {t.resetLinkSentMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin text-white" />
          ) : (
            <Mail className="h-4 w-4 text-white" />
          )}
          <span>{t.sendResetLinkBtn}</span>
        </button>
      </form>
    </AuthCardShell>
  );
}
