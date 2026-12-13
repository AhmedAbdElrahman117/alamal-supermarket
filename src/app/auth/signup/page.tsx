"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isValidEgyptianMobile, normalizeEgyptianPhone } from "@/lib/payments/validators";
import { useAuth, useLocale, useToast } from "@/providers/AppProviders";

function SignupFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

  const { t } = useLocale();
  const { refreshProfile } = useAuth();
  const { pushToast } = useToast();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = normalizeEgyptianPhone(phone);

    if (cleanName.length < 2) {
      setErrorMsg("Full name must be at least 2 characters.");
      return;
    }
    if (!isValidEgyptianMobile(cleanPhone)) {
      setErrorMsg("Enter a valid 11-digit Egyptian mobile number (010, 011, 012, or 015).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: cleanName, phone: cleanPhone },
        },
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }

      if (!data.session || !data.user) {
        setInfoMsg(
          "Account created! Please confirm your email from your inbox, then sign in to complete setup."
        );
        return;
      }

      const { error: rpcError } = await supabase.rpc("sign_in_customer", {
        p_id: data.user.id,
        p_full_name: cleanName,
        p_email: cleanEmail,
        p_phone: cleanPhone,
      });

      if (rpcError) {
        if (rpcError.code === "23505") {
          setErrorMsg("This Egyptian phone number is already linked to another account.");
        } else {
          setErrorMsg(rpcError.message);
        }
        return;
      }

      await refreshProfile();
      pushToast(t.createAccountBtn, "success");
      router.replace(safeNext);
      router.refresh();
    } catch {
      setErrorMsg("Could not create your account right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignup() {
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
      setErrorMsg("Could not connect to Google sign-up.");
      setGoogleLoading(false);
    }
  }

  return (
    <AuthCardShell title={t.signupTitle} subtitle={t.signupSubtitle}>
      <button
        type="button"
        onClick={() => void handleGoogleSignup()}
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
        <span>{t.signUpWithGoogle}</span>
      </button>

      <div className="my-5 flex items-center gap-3 text-xs font-medium text-subtle">
        <span className="h-px flex-1 bg-outline" />
        <span>{t.orWithEmail}</span>
        <span className="h-px flex-1 bg-outline" />
      </div>

      <form onSubmit={handleSignup} className="space-y-4" noValidate>
        <div>
          <label htmlFor="signup-name" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.fullNameLabel}
          </label>
          <input
            id="signup-name"
            type="text"
            dir="auto"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t.fullNamePlaceholder}
            className="glow-input w-full rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none"
          />
        </div>

        <div>
          <label htmlFor="signup-phone" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.phoneLabel}
          </label>
          <input
            id="signup-phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t.phonePlaceholder}
            className="glow-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm text-ink outline-none"
          />
        </div>

        <div>
          <label htmlFor="signup-email" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.emailLabel}
          </label>
          <input
            id="signup-email"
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
          <label htmlFor="signup-password" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.passwordLabel}
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.passwordPlaceholder}
              className="glow-input w-full rounded-xl py-2.5 pe-11 ps-3.5 text-sm text-ink outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute end-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-muted hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="signup-confirm" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.confirmPasswordLabel}
          </label>
          <input
            id="signup-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={t.confirmPasswordPlaceholder}
            className="glow-input w-full rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none"
          />
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-tint/60 px-3.5 py-2.5 text-xs font-semibold text-danger"
          >
            {errorMsg}
          </p>
        )}

        {infoMsg && (
          <p
            role="status"
            className="rounded-xl border border-success/30 bg-success-tint px-3.5 py-2.5 text-xs font-semibold text-success"
          >
            {infoMsg}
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
            <UserPlus className="h-4 w-4 text-white" aria-hidden="true" />
          )}
          <span>{submitting ? t.saving : t.createAccountBtn}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {t.hasAccountPrompt}{" "}
        <Link
          href={`/auth/login?next=${encodeURIComponent(safeNext)}`}
          className="font-semibold text-brand-strong hover:underline"
        >
          {t.signInLink}
        </Link>
      </p>
    </AuthCardShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-md shimmer-block rounded-2xl" />}>
      <SignupFormInner />
    </Suspense>
  );
}
