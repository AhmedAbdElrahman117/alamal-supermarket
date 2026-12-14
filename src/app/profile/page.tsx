"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { AlertTriangle, Loader2, Mail, MapPin, Phone, Save, Trash2, User } from "lucide-react";
import { GoogleMapsLocationPicker } from "@/components/location/GoogleMapsLocationPicker";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { purgeUserScopedCache } from "@/lib/cache/local-cache";
import {
  SUPPORTED_SHIPPING_ZONES,
  detectShippingZone,
  type SupportedShippingGovernorate,
} from "@/lib/location/shipping-zones";
import { isValidEgyptianMobile, normalizeEgyptianPhone } from "@/lib/payments/validators";
import { useAuth, useLocale, useToast } from "@/providers/AppProviders";
import { SPRING_SNAPPY } from "@/components/motion/MotionPrimitives";

function normalizeGov(raw: string | null | undefined): SupportedShippingGovernorate {
  if (raw === "Alexandria" || raw === "Beni Suef") return raw;
  return "Cairo";
}

export default function ProfilePage() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { profile, authUserId, refreshProfile, isLoading } = useAuth();
  const { pushToast } = useToast();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [governorate, setGovernorate] = useState<SupportedShippingGovernorate>("Cairo");
  const [city, setCity] = useState("");
  const [addressText, setAddressText] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [locationLat, setLocationLat] = useState<number | null>(null);
  const [locationLng, setLocationLng] = useState<number | null>(null);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone);
      setGovernorate(normalizeGov(profile.delivery_governorate));
      setCity(profile.delivery_city ?? "");
      setAddressText(profile.delivery_address_text ?? "");
      setDeliveryNotes(profile.delivery_notes ?? "");
      setLocationLat(profile.location_lat ?? null);
      setLocationLng(profile.location_lng ?? null);
    }
  }, [profile]);

  const isDirty =
    Boolean(profile) &&
    (fullName.trim() !== profile?.full_name ||
      normalizeEgyptianPhone(phone) !== normalizeEgyptianPhone(profile?.phone || "") ||
      governorate !== normalizeGov(profile?.delivery_governorate) ||
      city.trim() !== (profile?.delivery_city ?? "") ||
      addressText.trim() !== (profile?.delivery_address_text ?? "") ||
      deliveryNotes.trim() !== (profile?.delivery_notes ?? "") ||
      locationLat !== (profile?.location_lat ?? null) ||
      locationLng !== (profile?.location_lng ?? null));

  const locationOutsideZones =
    locationLat !== null && locationLng !== null && !detectShippingZone(locationLat, locationLng);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !authUserId) return;
    setErrorMsg(null);

    const cleanName = fullName.trim();
    const cleanPhone = normalizeEgyptianPhone(phone);
    const cleanCity = city.trim();
    const cleanAddress = addressText.trim();

    if (cleanName.length < 2) {
      setErrorMsg("Full name must be at least 2 characters.");
      return;
    }
    if (!isValidEgyptianMobile(cleanPhone)) {
      setErrorMsg("Enter a valid 11-digit Egyptian mobile number (010/011/012/015).");
      return;
    }
    if (locationLat !== null && locationLng !== null && !detectShippingZone(locationLat, locationLng)) {
      setErrorMsg(t.shippingOutsideZonesError);
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.rpc("sign_in_customer", {
        p_id: authUserId,
        p_full_name: cleanName,
        p_email: profile.email,
        p_phone: cleanPhone,
        p_delivery_governorate: governorate,
        p_delivery_city: cleanCity || null,
        p_delivery_address_text: cleanAddress || null,
        p_delivery_notes: deliveryNotes.trim() || null,
        p_location_lat: locationLat,
        p_location_lng: locationLng,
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

  async function handleConfirmDeleteAccount() {
    setDeleteError(null);
    setDeleting(true);
    try {
      const { data, error } = await supabase.functions.invoke("delete-account", {
        method: "POST",
      });

      if (error || (data && typeof data === "object" && "error" in data && data.error)) {
        const msg =
          (data && typeof data === "object" && "error" in data && String(data.error)) ||
          error?.message ||
          "Could not delete your account. Please try again.";
        setDeleteError(msg);
        setDeleteDialogOpen(false);
        return;
      }

      purgeUserScopedCache();
      await supabase.auth.signOut();
      setDeleteDialogOpen(false);
      pushToast(t.accountDeletedToast, "info");
      router.replace("/");
      router.refresh();
    } catch {
      setDeleteError("Unexpected error while deleting your account. Please try again.");
      setDeleteDialogOpen(false);
    } finally {
      setDeleting(false);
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
        className="space-y-6 rounded-2xl border border-outline bg-surface p-6"
        noValidate
      >
        <div>
          <label htmlFor="profile-email" className="mb-1.5 block text-sm font-semibold text-ink">
            {t.emailLabel}
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute inset-s-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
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
              <User className="pointer-events-none absolute inset-s-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
              <input
                id="profile-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="glow-input w-full rounded-xl py-2.5 pe-3.5 ps-10 text-start text-sm text-ink outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-phone" className="mb-1.5 block text-sm font-semibold text-ink">
              {t.phoneLabel}
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute inset-s-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
              <input
                id="profile-phone"
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`glow-input w-full rounded-xl py-2.5 font-mono text-sm text-ink outline-none ${
                  locale === "ar" ? "pl-3.5 pr-10 text-right" : "pl-10 pr-3.5 text-left"
                }`}
              />
            </div>
          </div>
        </div>

        {/* Saved Delivery Address & Google Maps Pin */}
        <div className="space-y-4 border-t border-outline pt-5">
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-ink">{t.profileAddressTitle}</h2>
              <p className="text-xs text-muted">{t.profileAddressSubtitle}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-gov" className="mb-1.5 block text-sm font-semibold text-ink">
                {t.governorateLabel}
              </label>
              <select
                id="profile-gov"
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value as SupportedShippingGovernorate)}
                className="glow-input w-full rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none"
              >
                {SUPPORTED_SHIPPING_ZONES.map((z) => (
                  <option key={z.value} value={z.value}>
                    {locale === "ar" ? z.ar : z.en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="profile-city" className="mb-1.5 block text-sm font-semibold text-ink">
                {t.cityLabel}
              </label>
              <input
                id="profile-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={t.cityPlaceholder}
                className="glow-input w-full rounded-xl px-3.5 py-2.5 text-start text-sm text-ink outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-address" className="mb-1.5 block text-sm font-semibold text-ink">
              {t.addressLabel}
            </label>
            <input
              id="profile-address"
              type="text"
              value={addressText}
              onChange={(e) => setAddressText(e.target.value)}
              placeholder={t.addressPlaceholder}
              className="glow-input w-full rounded-xl px-3.5 py-2.5 text-start text-sm text-ink outline-none"
            />
          </div>

          <div>
            <label htmlFor="profile-notes" className="mb-1.5 block text-sm font-semibold text-ink">
              {t.deliveryNotesLabel}
            </label>
            <input
              id="profile-notes"
              type="text"
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              placeholder={t.deliveryNotesPlaceholder}
              className="glow-input w-full rounded-xl px-3.5 py-2.5 text-start text-sm text-ink outline-none"
            />
          </div>

          <GoogleMapsLocationPicker
            governorate={governorate}
            lat={locationLat}
            lng={locationLng}
            onChange={({ lat, lng, detectedGovernorate }) => {
              setLocationLat(lat);
              setLocationLng(lng);
              if (detectedGovernorate) {
                setGovernorate(detectedGovernorate);
              }
              if (errorMsg) setErrorMsg(null);
            }}
          />
        </div>

        {errorMsg && (
          <p role="alert" className="rounded-xl bg-danger-tint/60 px-3.5 py-2.5 text-xs font-semibold text-danger">
            {errorMsg}
          </p>
        )}

        <div className="flex justify-end">
          <motion.button
            type="submit"
            whileHover={!isDirty || saving || locationOutsideZones ? undefined : { scale: 1.02, y: -1 }}
            whileTap={!isDirty || saving || locationOutsideZones ? undefined : { scale: 0.97 }}
            transition={SPRING_SNAPPY}
            disabled={!isDirty || saving || locationOutsideZones}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin text-white" /> : <Save className="h-4 w-4 text-white" />}
            <span>{saving ? t.saving : t.saveChangesBtn}</span>
          </motion.button>
        </div>
      </form>

      {/* Danger Zone — Delete Account (via Admin Edge Function, Preserves Orders) */}
      <section
        aria-labelledby="danger-zone-heading"
        className="space-y-4 rounded-2xl border border-danger/35 bg-surface p-6"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-tint text-danger">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="danger-zone-heading" className="font-display text-base font-bold text-danger">
              {t.dangerZoneTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">{t.dangerZoneSubtitle}</p>
          </div>
        </div>

        {deleteError && (
          <p role="alert" className="rounded-xl bg-danger-tint/60 px-3.5 py-2.5 text-xs font-semibold text-danger">
            {deleteError}
          </p>
        )}

        <div className="flex justify-end">
          <motion.button
            type="button"
            whileHover={deleting ? undefined : { scale: 1.02, y: -1 }}
            whileTap={deleting ? undefined : { scale: 0.97 }}
            transition={SPRING_SNAPPY}
            disabled={deleting}
            onClick={() => setDeleteDialogOpen(true)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-danger/45 bg-danger-tint/50 px-5 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger-accent hover:text-white disabled:opacity-60"
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{deleting ? t.deletingAccountBtn : t.deleteAccountBtn}</span>
          </motion.button>
        </div>
      </section>

      <ConfirmDialog
        open={deleteDialogOpen}
        title={t.deleteAccountConfirmTitle}
        description={t.deleteAccountConfirmBody}
        confirmLabel={deleting ? t.deletingAccountBtn : t.deleteAccountBtn}
        cancelLabel={t.cancel}
        danger
        onConfirm={() => void handleConfirmDeleteAccount()}
        onCancel={() => {
          if (!deleting) setDeleteDialogOpen(false);
        }}
      />
    </section>
  );
}
