import type { Locale } from "./dictionaries";

export const FREE_DELIVERY_THRESHOLD_EGP = 500;
export const STANDARD_DELIVERY_FEE_EGP = 35;

export function formatEgp(amount: number, locale: Locale = "en"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);

  return locale === "ar" ? `${formatted} ج.م` : `${formatted} EGP`;
}

export function formatInteger(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(safe);
}

export function getDiscountPercent(
  priceEgp: number,
  salePriceEgp: number | null | undefined
): number | null {
  if (
    typeof salePriceEgp !== "number" ||
    !Number.isFinite(salePriceEgp) ||
    !Number.isFinite(priceEgp) ||
    salePriceEgp <= 0 ||
    salePriceEgp >= priceEgp
  ) {
    return null;
  }
  return Math.max(1, Math.min(99, Math.round(((priceEgp - salePriceEgp) / priceEgp) * 100)));
}

export function formatShortDate(iso: string, locale: Locale = "en"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}
