export type SupportedShippingGovernorate = "Cairo" | "Alexandria" | "Beni Suef";

export interface ShippingZone {
  value: SupportedShippingGovernorate;
  en: string;
  ar: string;
  center: { lat: number; lng: number };
  bounds: { minLat: number; maxLat: number; minLng: number; maxLng: number };
}

export const SUPPORTED_SHIPPING_ZONES: ShippingZone[] = [
  {
    value: "Cairo",
    en: "Cairo",
    ar: "القاهرة",
    center: { lat: 30.0444, lng: 31.2357 },
    bounds: { minLat: 29.75, maxLat: 30.32, minLng: 31.05, maxLng: 31.8 },
  },
  {
    value: "Alexandria",
    en: "Alexandria",
    ar: "الإسكندرية",
    center: { lat: 31.2001, lng: 29.9187 },
    bounds: { minLat: 30.85, maxLat: 31.38, minLng: 29.55, maxLng: 30.2 },
  },
  {
    value: "Beni Suef",
    en: "Beni Suef",
    ar: "بني سويف",
    center: { lat: 29.0661, lng: 31.0994 },
    bounds: { minLat: 28.75, maxLat: 29.45, minLng: 30.75, maxLng: 31.35 },
  },
];

export function detectShippingZone(lat: number, lng: number): ShippingZone | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return (
    SUPPORTED_SHIPPING_ZONES.find(
      (z) =>
        lat >= z.bounds.minLat &&
        lat <= z.bounds.maxLat &&
        lng >= z.bounds.minLng &&
        lng <= z.bounds.maxLng
    ) ?? null
  );
}

/**
 * Extracts (lat, lng) from any common Google Maps URL format or plain "lat, lng" string:
 *  - https://www.google.com/maps/@30.0444,31.2357,15z
 *  - https://www.google.com/maps?q=30.0444,31.2357
 *  - https://www.google.com/maps/place/...!3d30.0444!4d31.2357
 *  - 30.0444, 31.2357
 */
export function parseGoogleMapsInput(raw: string): { lat: number; lng: number } | null {
  const input = raw.trim();
  if (!input) return null;

  const patterns = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|query)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/,
  ];

  for (const regex of patterns) {
    const match = input.match(regex);
    if (match) {
      const lat = Number.parseFloat(match[1]);
      const lng = Number.parseFloat(match[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
      }
    }
  }
  return null;
}
