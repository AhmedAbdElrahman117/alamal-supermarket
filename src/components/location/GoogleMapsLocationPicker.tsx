"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
} from "lucide-react";
import {
  SUPPORTED_SHIPPING_ZONES,
  detectShippingZone,
  parseGoogleMapsInput,
  type SupportedShippingGovernorate,
} from "@/lib/location/shipping-zones";
import { useLocale } from "@/providers/AppProviders";
import { SPRING_SNAPPY } from "@/components/motion/MotionPrimitives";

interface GoogleMapsLocationPickerProps {
  governorate: SupportedShippingGovernorate;
  lat: number | null;
  lng: number | null;
  onChange: (next: {
    lat: number;
    lng: number;
    detectedGovernorate: SupportedShippingGovernorate | null;
  }) => void;
}

export function GoogleMapsLocationPicker({
  governorate,
  lat,
  lng,
  onChange,
}: GoogleMapsLocationPickerProps) {
  const { locale, t } = useLocale();
  const [mapsInput, setMapsInput] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const activeZone =
    SUPPORTED_SHIPPING_ZONES.find((z) => z.value === governorate) ?? SUPPORTED_SHIPPING_ZONES[0];

  const displayLat = lat ?? activeZone.center.lat;
  const displayLng = lng ?? activeZone.center.lng;
  const hasSelectedPin = lat !== null && lng !== null;
  const detectedZone = hasSelectedPin ? detectShippingZone(lat, lng) : null;
  const isOutsideShippingZones = hasSelectedPin && !detectedZone;

  function applyCoordinates(nextLat: number, nextLng: number) {
    setParseError(null);
    setGeoError(null);
    const zone = detectShippingZone(nextLat, nextLng);
    onChange({
      lat: Number(nextLat.toFixed(6)),
      lng: Number(nextLng.toFixed(6)),
      detectedGovernorate: zone?.value ?? null,
    });
  }

  async function fallbackIpLocation(): Promise<boolean> {
    try {
      const res = await fetch("https://ipwho.is/", { signal: AbortSignal.timeout(6000) });
      if (!res.ok) return false;
      const data = (await res.json()) as {
        success?: boolean;
        latitude?: number;
        longitude?: number;
      };
      if (
        data?.success &&
        typeof data.latitude === "number" &&
        typeof data.longitude === "number"
      ) {
        applyCoordinates(data.latitude, data.longitude);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  function handleDetectGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocating(true);
      void fallbackIpLocation().then((ok) => {
        setLocating(false);
        if (!ok) setGeoError(t.locationGpsUnavailable);
      });
      return;
    }

    setLocating(true);
    setGeoError(null);
    setParseError(null);

    const onSuccess = (pos: GeolocationPosition) => {
      setLocating(false);
      applyCoordinates(pos.coords.latitude, pos.coords.longitude);
    };

    const handleFinalFailure = async (err: GeolocationPositionError) => {
      // Only show permission error if the browser explicitly denied permission (code 1)
      if (err.code === err.PERMISSION_DENIED) {
        setLocating(false);
        setGeoError(t.locationGpsDenied);
        return;
      }
      // On desktop PCs where hardware GPS is unavailable/timed out (code 2/3),
      // fall back cleanly to IP-based location lookup.
      const ok = await fallbackIpLocation();
      setLocating(false);
      if (!ok) {
        setGeoError(
          locale === "ar"
            ? "تعذر تحديد موقع جهازك تلقائياً. اختر المحافظة أو الصق رابط خرائط جوجل بالأسفل."
            : "Your device could not lock a GPS signal. Please pick your governorate or paste a Google Maps link below."
        );
      }
    };

    // Tier 1: Fast network/Wi-Fi + GPS location (works reliably on Windows desktops & phones)
    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (firstErr) => {
        if (firstErr.code === firstErr.PERMISSION_DENIED) {
          void handleFinalFailure(firstErr);
          return;
        }
        // Tier 2: Retry with relaxed accuracy & cached position
        navigator.geolocation.getCurrentPosition(
          onSuccess,
          (secondErr) => {
            void handleFinalFailure(secondErr);
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
        );
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
    );
  }

  function handleApplyMapsInput() {
    const parsed = parseGoogleMapsInput(mapsInput);
    if (!parsed) {
      setParseError(t.locationInvalidLink);
      return;
    }
    applyCoordinates(parsed.lat, parsed.lng);
  }

  const googleMapsOpenUrl = `https://www.google.com/maps/search/?api=1&query=${displayLat},${displayLng}`;
  const googleMapsEmbedUrl = `https://maps.google.com/maps?q=${displayLat},${displayLng}&z=14&output=embed`;

  return (
    <div className="space-y-3 rounded-2xl border border-outline bg-surface-raised p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
          <span className="text-sm font-bold text-ink">{t.googleMapsSectionTitle}</span>
        </div>
        <a
          href={googleMapsOpenUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-strong hover:underline"
        >
          <span>{t.openGoogleMapsBtn}</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      <p className="text-xs leading-relaxed text-muted">{t.googleMapsHelperText}</p>

      {/* Quick Shipping Zone Presets + GPS Detect */}
      <div className="flex flex-wrap items-center gap-2">
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          onClick={handleDetectGps}
          disabled={locating}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white transition hover:brightness-105 disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-white" aria-hidden="true" />
          ) : (
            <LocateFixed className="h-3.5 w-3.5 text-white" aria-hidden="true" />
          )}
          <span>{locating ? t.detectingLocation : t.useCurrentLocationBtn}</span>
        </motion.button>

        {SUPPORTED_SHIPPING_ZONES.map((zone) => {
          const isSelected = detectedZone?.value === zone.value;
          return (
            <motion.button
              key={zone.value}
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              onClick={() => applyCoordinates(zone.center.lat, zone.center.lng)}
              className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                isSelected
                  ? "border-brand bg-brand-tint text-brand-strong"
                  : "border-outline bg-surface text-ink hover:border-brand"
              }`}
            >
              {locale === "ar" ? zone.ar : zone.en}
            </motion.button>
          );
        })}
      </div>

      {/* Paste Google Maps URL or Coordinates */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          dir="ltr"
          value={mapsInput}
          onChange={(e) => {
            setMapsInput(e.target.value);
            if (parseError) setParseError(null);
          }}
          placeholder={t.pasteGoogleMapsPlaceholder}
          aria-label={t.pasteGoogleMapsPlaceholder}
          className="glow-input flex-1 rounded-xl px-3 py-2 text-xs text-ink outline-none"
        />
        <button
          type="button"
          onClick={handleApplyMapsInput}
          className="cursor-pointer rounded-xl border border-outline bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
        >
          {t.applyLocationBtn}
        </button>
      </div>

      {parseError && (
        <p role="alert" className="text-xs font-semibold text-danger">
          {parseError}
        </p>
      )}
      {geoError && (
        <p role="alert" className="text-xs font-semibold text-danger">
          {geoError}
        </p>
      )}

      {/* Embedded Google Maps Preview */}
      <div className="relative h-52 w-full overflow-hidden rounded-xl border border-outline bg-surface">
        <iframe
          title="Google Maps location preview"
          src={googleMapsEmbedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full w-full border-0"
        />
      </div>

      {/* Shipping Zone Validation Feedback */}
      {hasSelectedPin && detectedZone && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-success/30 bg-success-tint px-3.5 py-2.5 text-xs font-semibold text-success"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p>
              {t.shippingZoneSupportedPrefix}{" "}
              <strong>{locale === "ar" ? detectedZone.ar : detectedZone.en}</strong>
            </p>
            <p className="ltr-isolate mt-0.5 font-mono text-[11px] opacity-85">
              {lat.toFixed(5)}, {lng.toFixed(5)}
            </p>
          </div>
        </div>
      )}

      {isOutsideShippingZones && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/35 bg-danger-tint/70 px-3.5 py-3 text-xs font-semibold text-danger"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{t.shippingOutsideZonesError}</p>
        </div>
      )}
    </div>
  );
}
