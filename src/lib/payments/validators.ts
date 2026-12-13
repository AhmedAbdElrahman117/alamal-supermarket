import type { CardBrand, EgyptianPaymentMethod } from "./types";

export function normalizeEgyptianPhone(raw: string): string {
  const digits = raw.replace(/[\s()-]+/g, "");
  if (/^\+201[0125][0-9]{8}$/.test(digits)) {
    return "0" + digits.slice(3);
  }
  if (/^201[0125][0-9]{8}$/.test(digits)) {
    return "0" + digits.slice(2);
  }
  if (/^1[0125][0-9]{8}$/.test(digits)) {
    return "0" + digits;
  }
  return digits;
}

export function isValidEgyptianMobile(raw: string): boolean {
  return /^01[0125][0-9]{8}$/.test(normalizeEgyptianPhone(raw));
}

export function validateEgyptianWallet(
  method: Exclude<EgyptianPaymentMethod, "credit_debit_card">,
  rawPhone: string
): { valid: boolean; normalized: string; errorKey?: string } {
  const normalized = normalizeEgyptianPhone(rawPhone);
  const prefixMap: Record<typeof method, { regex: RegExp; errorKey: string }> = {
    vodafone_cash: { regex: /^010[0-9]{8}$/, errorKey: "walletPhoneHintVodafone" },
    orange_cash: { regex: /^012[0-9]{8}$/, errorKey: "walletPhoneHintOrange" },
    e_and_money: { regex: /^011[0-9]{8}$/, errorKey: "walletPhoneHintEtisalat" },
  };
  const rule = prefixMap[method];
  if (!rule.regex.test(normalized)) {
    return { valid: false, normalized, errorKey: rule.errorKey };
  }
  return { valid: true, normalized };
}

export function detectCardBrand(rawCardNumber: string): CardBrand | null {
  const digits = rawCardNumber.replace(/\D/g, "");
  if (!digits) return null;
  // Egyptian Meeza national card BIN range (507803 - 507810)
  if (/^5078(0[3-9]|10)/.test(digits)) {
    return "meeza";
  }
  if (/^4/.test(digits)) {
    return "visa";
  }
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) {
    return "mastercard";
  }
  return null;
}

export function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

export function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function passesLuhnCheck(rawCardNumber: string): boolean {
  const digits = rawCardNumber.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function isValidCardExpiry(mmYy: string): boolean {
  const match = mmYy.trim().match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

export function isValidCvv(cvv: string): boolean {
  return /^\d{3,4}$/.test(cvv.trim());
}
