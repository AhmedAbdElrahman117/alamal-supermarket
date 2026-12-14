"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Loader2, Phone, UserCheck } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { GoogleMapsLocationPicker } from "@/components/location/GoogleMapsLocationPicker";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  SUPPORTED_SHIPPING_ZONES,
  detectShippingZone,
  type SupportedShippingGovernorate,
} from "@/lib/location/shipping-zones";
import { isValidEgyptianMobile, normalizeEgyptianPhone } from "@/lib/payments/validators";
import { useAuth, useLocale, useToast } from "@/providers/AppProviders";

function CompleteProfileInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

  const { locale, t } = useLocale();
  const { refreshProfile, signOut } = useAuth();
  const { pushToast } = useToast();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [hasPrefilledPhone, setHasPrefilledPhone] = useState(false);

  const [governorate, setGovernorate] = useState<SupportedShippingGovernorate>("Cairo");
  const [city, setCity] = useState("");
  const [addressText, setAddressText] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [locationLat, setLocationLat] = useState<number | null>(null);
  const [locationLng, setLocationLng] = useState<number | null>(null);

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

      // Carry over the Egyptian phone already entered during sign-up so we never ask twice
      const rawMetaPhone =
        (typeof user.user_metadata?.phone === "string" && user.user_metadata.phone) ||
        user.phone ||
        "";
      const normalizedMetaPhone = normalizeEgyptianPhone(rawMetaPhone);
      if (isValidEgyptianMobile(normalizedMetaPhone)) {
        setPhone(normalizedMetaPhone);
        setHasPrefilledPhone(true);
      }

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
    const cleanCity = city.trim();
    const cleanAddress = addressText.trim();

    if (cleanName.length < 2) {
      setErrorMsg("Full name must be at least 2 characters.");
      return;
    }
    if (!isValidEgyptianMobile(cleanPhone)) {
      setErrorMsg("Enter a valid 11-digit Egyptian mobile number (010, 011, 012, or 015).");
      return;
    }
    if (cleanCity.length < 2) {
      setErrorMsg("Please enter your city or district.");
      return;
    }
    if (cleanAddress.length < 5) {
      setErrorMsg("Please enter your street, building, floor, and apartment.");
      return;
    }
    if (locationLat === null || locationLng === null) {
      setErrorMsg(t.locationRequiredError);
      return;
    }

    const zone = detectShippingZone(locationLat, locationLng);
    if (!zone) {
      setErrorMsg(t.shippingOutsideZonesError);
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.rpc("sign_in_customer", {
        p_id: userId,
        p_full_name: cleanName,
        p_email: email.trim().toLowerCase(),
        p_phone: cleanPhone,
        p_delivery_governorate: zone.value,
        p_delivery_city: cleanCity,
        p_delivery_address_text: cleanAddress,
        p_delivery_notes: deliveryNotes.trim() || null,
        p_location_lat: locationLat,
        p_location_lng: locationLng,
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
    return <div className="mx-auto h-96 max-w-xl shimmer-block rounded-2xl" />;
  }

  const locationOutsideZones =
    locationLat !== null && locationLng !== null && !detectShippingZone(locationLat, locationLng);

  return (
    <div className="mx-auto w-full max-w-xl [&>section]:max-w-xl">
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
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          <span>{t.cancelAndSignOut}</span>
        </button>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.fullNamePlaceholder}
                className="glow-input w-full rounded-xl px-3.5 py-2.5 text-start text-sm text-ink outline-none"
              />
            </div>
          </div>

          {/* Only ask for phone if it wasn't already entered during sign-up */}
          {hasPrefilledPhone ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-outline bg-surface-raised px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-muted">
                <Phone className="h-4 w-4 text-brand" aria-hidden="true" />
                <span className="font-semibold text-ink">{t.savedPhoneBadge}:</span>
                <span className="ltr-isolate font-mono font-bold text-brand-strong">{phone}</span>
              </div>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            </div>
          ) : (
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
                className={`glow-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm text-ink outline-none ${
                  locale === "ar" ? "text-right" : "text-left"
                }`}
              />
            </div>
          )}

          {/* Address Details */}
          <div className="rounded-xl border border-brand/25 bg-brand-tint/50 px-3.5 py-2.5 text-xs font-semibold text-brand-strong">
            {t.shippingZonesNotice}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="complete-gov" className="mb-1.5 block text-sm font-semibold text-ink">
                {t.governorateLabel}
              </label>
              <select
                id="complete-gov"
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
              <label htmlFor="complete-city" className="mb-1.5 block text-sm font-semibold text-ink">
                {t.cityLabel}
              </label>
              <input
                id="complete-city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={t.cityPlaceholder}
                className="glow-input w-full rounded-xl px-3.5 py-2.5 text-start text-sm text-ink outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="complete-address" className="mb-1.5 block text-sm font-semibold text-ink">
              {t.addressLabel}
            </label>
            <input
              id="complete-address"
              type="text"
              required
              value={addressText}
              onChange={(e) => setAddressText(e.target.value)}
              placeholder={t.addressPlaceholder}
              className="glow-input w-full rounded-xl px-3.5 py-2.5 text-start text-sm text-ink outline-none"
            />
          </div>

          <div>
            <label htmlFor="complete-notes" className="mb-1.5 block text-sm font-semibold text-ink">
              {t.deliveryNotesLabel}
            </label>
            <input
              id="complete-notes"
              type="text"
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              placeholder={t.deliveryNotesPlaceholder}
              className="glow-input w-full rounded-xl px-3.5 py-2.5 text-start text-sm text-ink outline-none"
            />
          </div>

          {/* Google Maps Location Picker + Shipping Zone Validation */}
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
            disabled={submitting || locationOutsideZones}
            className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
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
    </div>
  );
}

export default function CompleteProfilePage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-xl shimmer-block rounded-2xl" />}>
      <CompleteProfileInner />
    </Suspense>
  );
}
