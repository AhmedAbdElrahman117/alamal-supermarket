"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  CreditCard,
  Info,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
} from "lucide-react";
import { placeOrderAction } from "@/actions/orders.actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { invalidateCachePrefix } from "@/lib/cache/local-cache";
import { SUPPORTED_SHIPPING_ZONES } from "@/lib/location/shipping-zones";
import { formatEgp, formatInteger } from "@/lib/i18n/formatters";
import {
  detectCardBrand,
  formatCardNumberInput,
  formatExpiryInput,
  isValidCardExpiry,
  isValidCvv,
  isValidEgyptianMobile,
  normalizeEgyptianPhone,
  passesLuhnCheck,
  validateEgyptianWallet,
  type EgyptianPaymentMethod,
} from "@/lib/payments";
import { useCart, useLocale, useToast, type CustomerProfile } from "@/providers/AppProviders";
import {
  MOTION_EASE,
  SPRING_SNAPPY,
  startSafeViewTransition,
} from "@/components/motion/MotionPrimitives";

interface CheckoutClientProps {
  profile: CustomerProfile;
}

const WALLET_OPTIONS: Array<{
  id: Exclude<EgyptianPaymentMethod, "credit_debit_card">;
  badge: string;
  accentClass: string;
  prefix: string;
}> = [
  { id: "vodafone_cash", badge: "VF", accentClass: "bg-red-600 text-white", prefix: "010" },
  { id: "orange_cash", badge: "OR", accentClass: "bg-orange-500 text-white", prefix: "012" },
  { id: "e_and_money", badge: "e&", accentClass: "bg-rose-700 text-white", prefix: "011" },
];

export function CheckoutClient({ profile }: CheckoutClientProps) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { pushToast } = useToast();
  const { items, subtotalEgp, discountEgp, deliveryFeeEgp, totalEgp, clearCart } = useCart();

  // Pre-fill delivery fields from the customer's completed profile
  const [governorate, setGovernorate] = useState(profile.delivery_governorate || "Cairo");
  const [city, setCity] = useState(profile.delivery_city || "");
  const [addressText, setAddressText] = useState(profile.delivery_address_text || "");
  const [deliveryPhone, setDeliveryPhone] = useState(profile.phone || "");
  const [deliveryNotes, setDeliveryNotes] = useState(profile.delivery_notes || "");

  // Payment method state (ephemeral only — never stored in localStorage or DB)
  const [paymentMethod, setPaymentMethod] = useState<EgyptianPaymentMethod>("vodafone_cash");
  const [walletPhone, setWalletPhone] = useState(profile.phone || "");
  const [cardholderName, setCardholderName] = useState(profile.full_name || "");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const detectedBrand = useMemo(() => detectCardBrand(cardNumber), [cardNumber]);

  const walletLabel = (id: Exclude<EgyptianPaymentMethod, "credit_debit_card">) =>
    id === "vodafone_cash"
      ? t.vodafoneCash
      : id === "orange_cash"
        ? t.orangeCash
        : t.eAndMoney;

  const walletHint =
    paymentMethod === "vodafone_cash"
      ? t.walletPhoneHintVodafone
      : paymentMethod === "orange_cash"
        ? t.walletPhoneHintOrange
        : t.walletPhoneHintEtisalat;

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingCart className="h-7 w-7" />}
        title={t.cartEmptyTitle}
        description={t.cartEmptySubtitle}
        actionHref="/category/all"
        actionLabel={t.startShopping}
      />
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanDeliveryPhone = normalizeEgyptianPhone(deliveryPhone);
    if (city.trim().length < 2) {
      setErrorMsg("Please enter your city or district.");
      return;
    }
    if (addressText.trim().length < 5) {
      setErrorMsg("Please enter your street, building, floor, and apartment.");
      return;
    }
    if (!isValidEgyptianMobile(cleanDeliveryPhone)) {
      setErrorMsg("Enter a valid 11-digit Egyptian recipient phone number (010/011/012/015).");
      return;
    }

    let paymentWalletLast4: string | null = null;
    let cardLast4: string | null = null;
    let cardBrand: "visa" | "mastercard" | "meeza" | null = null;

    if (paymentMethod === "credit_debit_card") {
      if (cardholderName.trim().length < 3) {
        setErrorMsg("Please enter the cardholder name as shown on your card.");
        return;
      }
      if (!passesLuhnCheck(cardNumber)) {
        setErrorMsg("Please enter a valid Visa, Mastercard, or Meeza card number.");
        return;
      }
      if (!isValidCardExpiry(cardExpiry)) {
        setErrorMsg("Please enter a valid future expiry date (MM/YY).");
        return;
      }
      if (!isValidCvv(cardCvv)) {
        setErrorMsg("Please enter a valid 3 or 4 digit CVV security code.");
        return;
      }
      const digits = cardNumber.replace(/\D/g, "");
      cardLast4 = digits.slice(-4);
      cardBrand = detectedBrand || "visa";
    } else {
      const check = validateEgyptianWallet(paymentMethod, walletPhone);
      if (!check.valid) {
        setErrorMsg(walletHint);
        return;
      }
      paymentWalletLast4 = check.normalized.slice(-4);
    }

    setSubmitting(true);
    try {
      const result = await placeOrderAction({
        items: items.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
        })),
        paymentMethod,
        paymentWalletLast4,
        cardLast4,
        cardBrand,
        delivery: {
          governorate,
          city: city.trim(),
          addressText: addressText.trim(),
          phone: cleanDeliveryPhone,
          notes: deliveryNotes.trim(),
        },
      });

      if (!result.ok || !result.orderId) {
        if (result.isStockError) {
          invalidateCachePrefix("products:");
        }
        setErrorMsg(result.error || "Could not complete your order.");
        return;
      }

      // Immediately clear sensitive card/wallet form state in memory, clear cart, & invalidate caches
      setCardNumber("");
      setCardCvv("");
      setCardExpiry("");
      clearCart();
      invalidateCachePrefix("products:");
      invalidateCachePrefix(`user:${profile.id}:orders`);

      pushToast(`${t.orderNumberLabel}: ${result.orderNumber}`, "success");
      startSafeViewTransition(() => {
        router.replace(`/orders/${result.orderId}`);
        router.refresh();
      });
    } catch {
      setErrorMsg("Unexpected error while submitting your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-bold text-ink">{t.checkoutTitle}</h1>
        <p className="mt-1 text-sm text-muted">{t.checkoutSubtitle}</p>
      </header>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12" noValidate>
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Egyptian Delivery Address Form (Text Only — Zero Maps) */}
          <section
            aria-labelledby="delivery-section-heading"
            className="space-y-4 rounded-2xl border border-outline bg-surface p-6"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 id="delivery-section-heading" className="font-display text-lg font-bold text-ink">
                {t.deliverySectionTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="checkout-gov" className="mb-1.5 block text-xs font-semibold text-ink">
                  {t.governorateLabel}
                </label>
                <select
                  id="checkout-gov"
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="glow-input w-full rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none"
                >
                  {SUPPORTED_SHIPPING_ZONES.map((gov) => (
                    <option key={gov.value} value={gov.value}>
                      {locale === "ar" ? gov.ar : gov.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="checkout-city" className="mb-1.5 block text-xs font-semibold text-ink">
                  {t.cityLabel}
                </label>
                <input
                  id="checkout-city"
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
              <label htmlFor="checkout-address" className="mb-1.5 block text-xs font-semibold text-ink">
                {t.addressLabel}
              </label>
              <input
                id="checkout-address"
                type="text"
                required
                value={addressText}
                onChange={(e) => setAddressText(e.target.value)}
                placeholder={t.addressPlaceholder}
                className="glow-input w-full rounded-xl px-3.5 py-2.5 text-start text-sm text-ink outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="checkout-phone" className="mb-1.5 block text-xs font-semibold text-ink">
                  {t.deliveryPhoneLabel}
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  dir="ltr"
                  required
                  value={deliveryPhone}
                  onChange={(e) => setDeliveryPhone(e.target.value)}
                  placeholder="01012345678"
                  className={`glow-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm text-ink outline-none ${
                    locale === "ar" ? "text-right" : "text-left"
                  }`}
                />
              </div>

              <div>
                <label htmlFor="checkout-notes" className="mb-1.5 block text-xs font-semibold text-ink">
                  {t.deliveryNotesLabel}
                </label>
                <input
                  id="checkout-notes"
                  type="text"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder={t.deliveryNotesPlaceholder}
                  className="glow-input w-full rounded-xl px-3.5 py-2.5 text-start text-sm text-ink outline-none"
                />
              </div>
            </div>
          </section>

          {/* 2. Egyptian Payment Method Selector (Wallets + Cards) */}
          <section
            aria-labelledby="payment-section-heading"
            className="space-y-5 rounded-2xl border border-outline bg-surface p-6"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <CreditCard className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 id="payment-section-heading" className="font-display text-lg font-bold text-ink">
                {t.paymentSectionTitle}
              </h2>
            </div>

            {/* Egyptian E-Wallets */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-subtle">
                {t.eWalletsGroup}
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="radiogroup">
                {WALLET_OPTIONS.map((opt) => {
                  const selected = paymentMethod === opt.id;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      whileHover={{ y: -2, scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-start transition-colors ${
                        selected
                          ? "border-brand bg-brand-tint/60 shadow-xs ring-2 ring-brand/25"
                          : "border-outline bg-surface-raised hover:border-brand"
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold ${opt.accentClass}`}
                      >
                        {opt.badge}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink">{walletLabel(opt.id)}</p>
                        <p className="ltr-isolate font-mono text-[11px] text-subtle">
                          {opt.prefix}xxxxxxxx
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Credit / Debit / Meeza Card Selector */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-subtle">
                {t.cardsGroup}
              </p>
              <motion.button
                type="button"
                role="radio"
                aria-checked={paymentMethod === "credit_debit_card"}
                whileHover={{ y: -2, scale: 1.005 }}
                whileTap={{ scale: 0.99 }}
                transition={SPRING_SNAPPY}
                onClick={() => setPaymentMethod("credit_debit_card")}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-4 text-start transition-colors ${
                  paymentMethod === "credit_debit_card"
                    ? "border-brand bg-brand-tint/60 shadow-xs ring-2 ring-brand/25"
                    : "border-outline bg-surface-raised hover:border-brand"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white">
                    <CreditCard className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink">{t.creditDebitCard}</p>
                    <p className="text-xs text-muted">Visa • Mastercard • Meeza</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold">
                  <span className="rounded-md border border-outline bg-surface px-2 py-1 text-ink">
                    VISA
                  </span>
                  <span className="rounded-md border border-outline bg-surface px-2 py-1 text-ink">
                    MC
                  </span>
                  <span className="rounded-md border border-outline bg-surface px-2 py-1 text-brand-strong">
                    MEEZA
                  </span>
                </div>
              </motion.button>
            </div>

            {/* Dynamic Payment Form Inputs */}
            <AnimatePresence mode="wait">
            {paymentMethod !== "credit_debit_card" ? (
              <motion.div
                key={`wallet-${paymentMethod}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: MOTION_EASE }}
                className="space-y-3 rounded-2xl border border-outline bg-surface-raised p-4"
              >
                <label htmlFor="wallet-phone" className="block text-xs font-semibold text-ink">
                  {t.walletPhoneLabel} ({walletLabel(paymentMethod)})
                </label>
                <div className="relative">
                  <Smartphone className="pointer-events-none absolute inset-s-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
                  <input
                    id="wallet-phone"
                    type="tel"
                    dir="ltr"
                    required
                    value={walletPhone}
                    onChange={(e) => setWalletPhone(e.target.value)}
                    placeholder={
                      paymentMethod === "vodafone_cash"
                        ? "01012345678"
                        : paymentMethod === "orange_cash"
                          ? "01212345678"
                          : "01112345678"
                    }
                    className="glow-input w-full rounded-xl py-2.5 pe-4 ps-10 font-mono text-sm text-ink outline-none"
                  />
                </div>
                <p className="text-xs text-muted">{walletHint}</p>
                <div className="flex items-start gap-2 rounded-xl bg-brand-tint/60 p-3 text-xs text-brand-strong">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.walletGatewayNote}</span>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="card-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: MOTION_EASE }}
                className="space-y-4 rounded-2xl border border-outline bg-surface-raised p-4"
              >
                <div>
                  <label htmlFor="card-holder" className="mb-1.5 block text-xs font-semibold text-ink">
                    {t.cardholderLabel}
                  </label>
                  <input
                    id="card-holder"
                    type="text"
                    autoComplete="cc-name"
                    required
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    placeholder={t.cardholderPlaceholder}
                    className="glow-input w-full rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="card-number" className="text-xs font-semibold text-ink">
                      {t.cardNumberLabel}
                    </label>
                    {detectedBrand && (
                      <span className="rounded-md bg-brand-tint px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-brand-strong">
                        {detectedBrand}
                      </span>
                    )}
                  </div>
                  <input
                    id="card-number"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    autoComplete="cc-number"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                    placeholder="4532 0151 1283 0366"
                    className="glow-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm text-ink outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="card-expiry" className="mb-1.5 block text-xs font-semibold text-ink">
                      {t.cardExpiryLabel}
                    </label>
                    <input
                      id="card-expiry"
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      autoComplete="cc-exp"
                      required
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                      placeholder="12/29"
                      className="glow-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm text-ink outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="card-cvv" className="mb-1.5 block text-xs font-semibold text-ink">
                      {t.cardCvvLabel}
                    </label>
                    <input
                      id="card-cvv"
                      type="password"
                      inputMode="numeric"
                      dir="ltr"
                      maxLength={4}
                      autoComplete="cc-csc"
                      required
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="123"
                      className="glow-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm text-ink outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-xl bg-success-tint/70 p-3 text-xs text-success">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.cardSecurityNote}</span>
                </div>
              </motion.div>
            )}
            </AnimatePresence>

            {errorMsg && (
              <p
                role="alert"
                className="rounded-xl border border-danger/30 bg-danger-tint/60 px-4 py-3 text-xs font-semibold text-danger"
              >
                {errorMsg}
              </p>
            )}
          </section>
        </div>

        {/* Sticky Order Summary Aside */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-5 rounded-2xl border border-outline bg-surface p-6">
            <h2 className="font-display text-lg font-bold text-ink">{t.orderSummaryTitle}</h2>

            <ul className="max-h-64 space-y-3 overflow-y-auto pe-1">
              {items.map((item) => {
                const name = locale === "ar" ? item.nameAr : item.nameEn;
                const unit =
                  item.salePriceEgp && item.salePriceEgp < item.priceEgp
                    ? item.salePriceEgp
                    : item.priceEgp;
                return (
                  <li key={item.productId} className="flex items-center gap-3 text-xs">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-raised">
                      <Image src={item.imageUrl} alt={name} fill sizes="48px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">{name}</p>
                      <p className="ltr-isolate font-mono text-subtle">
                        {formatInteger(item.quantity)} × {formatEgp(unit, locale)}
                      </p>
                    </div>
                    <span className="ltr-isolate font-mono font-bold text-ink">
                      {formatEgp(unit * item.quantity, locale)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <dl className="space-y-2.5 border-y border-outline py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">{t.subtotal}</dt>
                <dd className="ltr-isolate font-mono font-semibold text-ink">
                  {formatEgp(subtotalEgp, locale)}
                </dd>
              </div>
              {discountEgp > 0 && (
                <div className="flex justify-between text-success">
                  <dt>{t.discountSavings}</dt>
                  <dd className="ltr-isolate font-mono font-semibold">
                    -{formatEgp(discountEgp, locale)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">{t.deliveryFee}</dt>
                <dd className="ltr-isolate font-mono font-semibold text-ink">
                  {deliveryFeeEgp === 0 ? t.freeDelivery : formatEgp(deliveryFeeEgp, locale)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-outline pt-3 text-base font-bold">
                <dt className="text-ink">{t.grandTotal}</dt>
                <dd className="ltr-isolate font-mono text-lg text-brand-strong">
                  {formatEgp(totalEgp, locale)}
                </dd>
              </div>
            </dl>

            <motion.button
              type="submit"
              whileHover={submitting ? undefined : { scale: 1.02, y: -1 }}
              whileTap={submitting ? undefined : { scale: 0.97 }}
              transition={SPRING_SNAPPY}
              disabled={submitting}
              className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin text-white" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-white" />
              )}
              <span>{submitting ? t.placingOrderBtn : t.placeOrderBtn}</span>
            </motion.button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-subtle">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Totals & stock verified server-side in PostgreSQL</span>
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
