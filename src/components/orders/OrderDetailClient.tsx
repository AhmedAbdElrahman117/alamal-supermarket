"use client";

import React from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { CheckCircle2, CreditCard, MapPin, Package } from "lucide-react";
import type { OrderItemRow, OrderRow } from "@/lib/catalog/types";
import { formatEgp, formatInteger, formatShortDate } from "@/lib/i18n/formatters";
import { useLocale } from "@/providers/AppProviders";
import { SPRING_SNAPPY, TransitionLink } from "@/components/motion/MotionPrimitives";

export function OrderDetailClient({
  order,
  items,
}: {
  order: OrderRow;
  items: OrderItemRow[];
}) {
  const { locale, t } = useLocale();

  const paymentLabel =
    order.payment_method === "vodafone_cash"
      ? t.vodafoneCash
      : order.payment_method === "orange_cash"
        ? t.orangeCash
        : order.payment_method === "e_and_money"
          ? t.eAndMoney
          : t.creditDebitCard;

  const maskedAccount = order.card_last4
    ? `${(order.card_brand || "CARD").toUpperCase()} •••• ${order.card_last4}`
    : order.payment_wallet_last4
      ? `•••• ${order.payment_wallet_last4}`
      : "";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-3xl border border-outline bg-surface p-6 text-center sm:p-8">
        <motion.div
          initial={{ scale: 0.4, rotate: -18, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={SPRING_SNAPPY}
          className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-success-tint text-success"
        >
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </motion.div>
        <span className="inline-block rounded-full bg-brand-tint px-3.5 py-1 text-xs font-semibold text-brand-strong">
          {t.orderConfirmedBadge}
        </span>
        <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
          {t.orderDetailTitle}
        </h1>
        <p className="ltr-isolate mt-1 font-mono text-sm font-semibold text-muted">
          {order.order_number} • {formatShortDate(order.created_at, locale)}
        </p>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-outline bg-surface p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-ink">
            <MapPin className="h-4 w-4 text-brand" />
            <h2>{t.deliveryToLabel}</h2>
          </div>
          <p className="text-sm font-semibold text-ink">
            {order.delivery_governorate}, {order.delivery_city}
          </p>
          <p className="mt-1 text-sm text-muted">{order.delivery_address_text}</p>
          <p className="ltr-isolate mt-2 font-mono text-xs font-semibold text-subtle">
            {order.delivery_phone}
          </p>
          {order.delivery_notes && (
            <p className="mt-2 rounded-xl bg-surface-raised p-2.5 text-xs text-muted">
              {order.delivery_notes}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-outline bg-surface p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-ink">
            <CreditCard className="h-4 w-4 text-brand" />
            <h2>{t.paymentMethodLabel}</h2>
          </div>
          <p className="text-sm font-semibold text-ink">{paymentLabel}</p>
          {maskedAccount && (
            <p className="ltr-isolate mt-1 font-mono text-xs font-semibold text-muted">
              {maskedAccount}
            </p>
          )}
          <div className="mt-3 space-y-1 text-xs text-muted">
            <p>
              <strong className="text-ink">{t.paymentStatusLabel}:</strong>{" "}
              {order.payment_status.replace(/_/g, " ")}
            </p>
            {order.payment_reference && (
              <p className="ltr-isolate font-mono text-[11px] text-subtle">
                {t.paymentRefLabel}: {order.payment_reference}
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-outline bg-surface p-6">
        <div className="mb-4 flex items-center gap-2">
          <Package className="h-4 w-4 text-brand" />
          <h2 className="font-display text-lg font-bold text-ink">{t.orderedItemsLabel}</h2>
        </div>

        <ul className="divide-y divide-outline">
          {items.map((item) => {
            const name =
              locale === "ar" && item.product_name_ar_snapshot
                ? item.product_name_ar_snapshot
                : item.product_name_snapshot;
            return (
              <li key={item.id} className="flex items-center gap-3 py-3">
                {item.product_image_snapshot && (
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-raised">
                    <Image
                      src={item.product_image_snapshot}
                      alt={name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{name}</p>
                  <p className="ltr-isolate font-mono text-xs text-subtle">
                    {formatInteger(item.quantity)} × {formatEgp(Number(item.unit_price_egp), locale)}
                    {item.unit_label_snapshot ? ` (${item.unit_label_snapshot})` : ""}
                  </p>
                </div>
                <span className="ltr-isolate font-mono text-sm font-bold text-ink">
                  {formatEgp(Number(item.line_total_egp), locale)}
                </span>
              </li>
            );
          })}
        </ul>

        <dl className="mt-4 space-y-2 border-t border-outline pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{t.subtotal}</dt>
            <dd className="ltr-isolate font-mono font-semibold text-ink">
              {formatEgp(Number(order.subtotal_egp), locale)}
            </dd>
          </div>
          {Number(order.discount_egp) > 0 && (
            <div className="flex justify-between text-success">
              <dt>{t.discountSavings}</dt>
              <dd className="ltr-isolate font-mono font-semibold">
                -{formatEgp(Number(order.discount_egp), locale)}
              </dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted">{t.deliveryFee}</dt>
            <dd className="ltr-isolate font-mono font-semibold text-ink">
              {Number(order.delivery_fee_egp) === 0
                ? t.freeDelivery
                : formatEgp(Number(order.delivery_fee_egp), locale)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-outline pt-3 text-base font-bold">
            <dt className="text-ink">{t.grandTotal}</dt>
            <dd className="ltr-isolate font-mono text-lg text-brand-strong">
              {formatEgp(Number(order.total_egp), locale)}
            </dd>
          </div>
        </dl>
      </section>

      <div className="flex flex-wrap justify-center gap-3">
        <motion.div whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.97 }} transition={SPRING_SNAPPY}>
          <TransitionLink
            href="/orders"
            className="inline-block rounded-xl border border-outline bg-surface-raised px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-brand"
          >
            {t.viewAllOrders}
          </TransitionLink>
        </motion.div>
        <motion.div whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.97 }} transition={SPRING_SNAPPY}>
          <TransitionLink
            href="/category/all"
            className="inline-block rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-105"
          >
            {t.continueShopping}
          </TransitionLink>
        </motion.div>
      </div>
    </div>
  );
}
