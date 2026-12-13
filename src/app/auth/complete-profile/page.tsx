"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Loader2, UserCheck } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isValidEgyptianMobile, normalizeEgyptianPhone } from "@/lib/payments/validators";
import { useAuth, useLocale, useToast } from "@/providers/AppProviders";

function CompleteProfileInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

  const { t } = useLocale();
  const { refreshProfile, signOut } = useAuth();
  const { pushToast } = useToast();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loadingUser, setLoadingUser] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!active) return;
      if (!user || !user.email) {
        router.replace("/auth/login");
        return;
      }
      setUserId(user.id);
      setEmail(user.email);
      const metaName =
        (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
        (typeof user.user_metadata?.name === "string" && user.user_metadata.name) ||
        user.email.split("@")[0];
      setFullName(metaName);
      setLoadingUser(false);
    })();
    return () => {
      active = false;
    };
  }, [router, supabase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!userId || !email) {
      router.replace("/auth/login");
      return;
    }

    const cleanName = fullName.trim();
    const cleanPhone = normalizeEgyptianPhone(phone);

    if (cleanName.length < 2) {
      setErrorMsg("Full name must be at least 2 characters.");
      return;
    }
    if (!isValidEgyptianMobile(cleanPhone)) {
      setErrorMsg("Enter a valid 11-digit Egyptian mobile number (010, 011, 012, or 015).");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.rpc("sign_in_customer", {
        p_id: userId,
        p_full_name: cleanName,
        p_email: email.trim().toLowerCase(),
        p_phone: cleanPhone,
      });

      if (error) {
        if (error.code === "23505") {
          setErrorMsg("This Egyptian mobile number is already registered with another account.");
        } else {
          setErrorMsg(error.message);
        }
        return;
      }

      await refreshProfile();
      pushToast(t.profileUpdatedToast, "success");
      router.replace(safeNext);
      router.refresh();
    } catch {
      setErrorMsg("Could not complete your profile. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingUser) {
    return <div className="mx-auto h-96 max-w-md shimmer-block rounded-2xl" />;
  }

  return (
    <AuthCardShell
      icon={<UserCheck className="h-6 w-6" />}
      title={t.completeProfileTitle}
      subtitle={t.completeProfileSubtitle}
    >
      <button
        type="button"
        onClick={() => void signOut()}
        className="mb-5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-brand-strong"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t.cancelAndSignOut}</span>
      </button>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="complete-email" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.emailLabel}
          </label>
          <input
            id="complete-email"
            type="email"
            value={email}
            readOnly
            aria-readonly="true"
            className="w-full cursor-not-allowed rounded-xl border border-outline bg-surface-raised px-3.5 py-2.5 text-sm text-muted"
          />
        </div>

        <div>
          <label htmlFor="complete-name" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.fullNameLabel}
          </label>
          <input
            id="complete-name"
            type="text"
            dir="auto"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t.fullNamePlaceholder}
            className="glow-input w-full rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none"
          />
        </div>

        <div>
          <label htmlFor="complete-phone" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.phoneLabel}
          </label>
          <input
            id="complete-phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            required
            autoFocus
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t.phonePlaceholder}
            className="glow-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm text-ink outline-none"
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

        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin text-white" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-white" aria-hidden="true" />
          )}
          <span>{submitting ? t.saving : t.completeProfileBtn}</span>
        </button>
      </form>
    </AuthCardShell>
  );
}

export default function CompleteProfilePage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-md shimmer-block rounded-2xl" />}>
      <CompleteProfileInner />
    </Suspense>
  );
}
