"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Loader2, Mail, Phone, Save, User } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isValidEgyptianMobile, normalizeEgyptianPhone } from "@/lib/payments/validators";
import { useAuth, useLocale, useToast } from "@/providers/AppProviders";
import { SPRING_SNAPPY } from "@/components/motion/MotionPrimitives";

export default function ProfilePage() {
  const { t } = useLocale();
  const { profile, authUserId, refreshProfile, isLoading } = useAuth();
  const { pushToast } = useToast();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone);
    }
  }, [profile]);

  const isDirty =
    Boolean(profile) &&
    (fullName.trim() !== profile?.full_name ||
      normalizeEgyptianPhone(phone) !== normalizeEgyptianPhone(profile?.phone || ""));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !authUserId) return;
    setErrorMsg(null);
    const cleanName = fullName.trim();
    const cleanPhone = normalizeEgyptianPhone(phone);

    if (cleanName.length < 2) {
      setErrorMsg("Full name must be at least 2 characters.");
      return;
    }
    if (!isValidEgyptianMobile(cleanPhone)) {
      setErrorMsg("Enter a valid 11-digit Egyptian mobile number (010/011/012/015).");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.rpc("sign_in_customer", {
        p_id: authUserId,
        p_full_name: cleanName,
        p_email: profile.email,
        p_phone: cleanPhone,
      });
      if (error) {
        setErrorMsg(
          error.code === "23505"
            ? "This phone number is already linked to another account."
            : error.message
        );
        return;
      }
      await refreshProfile();
      pushToast(t.profileUpdatedToast, "success");
    } finally {
      setSaving(false);
    }
  }

  if (isLoading || !profile) {
    return <div className="mx-auto h-72 max-w-2xl shimmer-block rounded-2xl" />;
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold text-ink">{t.profileTitle}</h1>
        <p className="mt-1 text-sm text-muted">{t.profileSubtitle}</p>
      </header>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-outline bg-surface p-6"
        noValidate
      >
        <div>
          <label htmlFor="profile-email" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.emailLabel}
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
            <input
              id="profile-email"
              type="email"
              readOnly
              value={profile.email}
              className="w-full cursor-not-allowed rounded-xl border border-outline bg-surface-raised py-2.5 pe-3.5 ps-10 text-sm text-muted"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className="mb-1.5 block text-sm font-semibold text-ink">
              {t.fullNameLabel}
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
              <input
                id="profile-name"
                type="text"
                dir="auto"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="glow-input w-full rounded-xl py-2.5 pe-3.5 ps-10 text-sm text-ink outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-phone" className="mb-1.5 block text-sm font-semibold text-ink">
              {t.phoneLabel}
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
              <input
                id="profile-phone"
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="glow-input w-full rounded-xl py-2.5 pe-3.5 ps-10 font-mono text-sm text-ink outline-none"
              />
            </div>
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="rounded-xl bg-danger-tint/60 px-3.5 py-2.5 text-xs font-semibold text-danger">
            {errorMsg}
          </p>
        )}

        <div className="flex justify-end">
          <motion.button
            type="submit"
            whileHover={!isDirty || saving ? undefined : { scale: 1.02, y: -1 }}
            whileTap={!isDirty || saving ? undefined : { scale: 0.97 }}
            transition={SPRING_SNAPPY}
            disabled={!isDirty || saving}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin text-white" /> : <Save className="h-4 w-4 text-white" />}
            <span>{saving ? t.saving : t.saveChangesBtn}</span>
          </motion.button>
        </div>
      </form>
    </section>
  );
}
