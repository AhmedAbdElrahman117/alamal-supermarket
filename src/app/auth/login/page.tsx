"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useAuth, useLocale, useToast } from "@/providers/AppProviders";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const oauthError = searchParams.get("error");

  const { t } = useLocale();
  const { refreshProfile } = useAuth();
  const { pushToast } = useToast();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(oauthError);

  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }

      const profile = await refreshProfile();
      if (!profile) {
        router.replace(`/auth/complete-profile?next=${encodeURIComponent(safeNext)}`);
        return;
      }

      pushToast(t.signInBtn, "success");
      router.replace(safeNext);
      router.refresh();
    } catch {
      setErrorMsg("Unable to sign in right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        setErrorMsg(error.message);
        setGoogleLoading(false);
      }
    } catch {
      setErrorMsg("Could not connect to Google sign-in.");
      setGoogleLoading(false);
    }
  }

  return (
    <AuthCardShell title={t.loginTitle} subtitle={t.loginSubtitle}>
      <button
        type="button"
        onClick={() => void handleGoogleLogin()}
        disabled={googleLoading || submitting}
        className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-outline bg-surface-raised px-4 py-3 text-sm font-semibold text-ink transition hover:border-brand disabled:opacity-60"
      >
        {googleLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-brand" aria-hidden="true" />
        ) : (
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
        )}
        <span>{t.continueWithGoogle}</span>
      </button>

      <div className="my-5 flex items-center gap-3 text-xs font-medium text-subtle">
        <span className="h-px flex-1 bg-outline" />
        <span>{t.orWithEmail}</span>
        <span className="h-px flex-1 bg-outline" />
      </div>

      <form onSubmit={handleEmailLogin} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.emailLabel}
          </label>
          <input
            id="login-email"
            type="email"
            dir="auto"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.emailPlaceholder}
            className="glow-input w-full rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-sm font-semibold text-ink">
              {t.passwordLabel}
            </label>
            <Link
              href="/auth/forgot-password"
              className="text-xs font-semibold text-brand-strong hover:underline"
            >
              {t.forgotPasswordLink}
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.passwordPlaceholder}
              className="glow-input w-full rounded-xl py-2.5 pe-11 ps-3.5 text-sm text-ink outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-e-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-muted hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-tint/60 px-3.5 py-2.5 text-xs font-semibold text-danger"
          >
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || googleLoading}
          className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin text-white" aria-hidden="true" />
          ) : (
            <LogIn className="h-4 w-4 text-white" aria-hidden="true" />
          )}
          <span>{submitting ? t.signingIn : t.signInBtn}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {t.noAccountPrompt}{" "}
        <Link
          href={`/auth/signup?next=${encodeURIComponent(safeNext)}`}
          className="font-semibold text-brand-strong hover:underline"
        >
          {t.signUpLink}
        </Link>
      </p>
    </AuthCardShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-md shimmer-block rounded-2xl" />}>
      <LoginFormInner />
    </Suspense>
  );
}
