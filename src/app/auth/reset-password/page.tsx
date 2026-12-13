"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLocale, useToast } from "@/providers/AppProviders";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { t } = useLocale();
  const { pushToast } = useToast();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      pushToast(t.updatePasswordBtn, "success");
      router.replace("/auth/login");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCardShell
      icon={<KeyRound className="h-6 w-6" />}
      title={t.resetPasswordTitle}
      subtitle={t.resetPasswordSubtitle}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reset-pwd" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.passwordLabel}
          </label>
          <input
            id="reset-pwd"
            type="password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.passwordPlaceholder}
            className="glow-input w-full rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none"
          />
        </div>
        <div>
          <label htmlFor="reset-confirm" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.confirmPasswordLabel}
          </label>
          <input
            id="reset-confirm"
            type="password"
            minLength={8}
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={t.confirmPasswordPlaceholder}
            className="glow-input w-full rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none"
          />
        </div>
        {errorMsg && (
          <p role="alert" className="rounded-xl bg-danger-tint/60 px-3.5 py-2.5 text-xs font-semibold text-danger">
            {errorMsg}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin text-white" />}
          <span>{t.updatePasswordBtn}</span>
        </button>
      </form>
    </AuthCardShell>
  );
}
