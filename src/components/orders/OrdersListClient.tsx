"use client";

import React from "react";
import { ArrowRight, Package } from "lucide-react";
import type { OrderRow } from "@/lib/catalog/types";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatEgp, formatShortDate } from "@/lib/i18n/formatters";
import { useLocale } from "@/providers/AppProviders";
import {
  MotionStaggerGrid,
  MotionStaggerItem,
  TransitionLink,
} from "@/components/motion/MotionPrimitives";

export function OrdersListClient({ orders }: { orders: OrderRow[] }) {
  const { locale, t } = useLocale();

  const paymentMethodLabel = (method: string) => {
    if (method === "vodafone_cash") return t.vodafoneCash;
    if (method === "orange_cash") return t.orangeCash;
    if (method === "e_and_money") return t.eAndMoney;
    return t.creditDebitCard;
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold text-ink">{t.ordersTitle}</h1>
        <p className="mt-1 text-sm text-muted">{t.ordersSubtitle}</p>
      </header>

      {orders.length === 0 ? (
        <EmptyState
          icon={<Package className="h-7 w-7" />}
          title={t.ordersEmptyTitle}
          description={t.ordersEmptySubtitle}
          actionHref="/category/all"
          actionLabel={t.startShopping}
        />
      ) : (
        <MotionStaggerGrid className="space-y-4">
          {orders.map((order) => (
            <MotionStaggerItem key={order.id} hoverLift>
              <TransitionLink
                href={`/orders/${order.id}`}
                className="glow-card group flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="ltr-isolate font-mono text-sm font-bold text-ink">
                      {order.order_number}
                    </span>
                    <span className="rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-semibold text-brand-strong">
                      {order.status.replace(/_/g, " ")}
                    </span>
                    <span className="rounded-full bg-surface-raised px-2.5 py-0.5 text-xs font-semibold text-muted">
                      {order.payment_status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs text-muted">
                    {paymentMethodLabel(order.payment_method)} • {order.delivery_governorate},{" "}
                    {order.delivery_city}
                  </p>
                  <p className="text-xs text-subtle">{formatShortDate(order.created_at, locale)}</p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="ltr-isolate font-mono text-lg font-bold text-brand-strong">
                    {formatEgp(Number(order.total_egp), locale)}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                </div>
              </TransitionLink>
            </MotionStaggerItem>
          ))}
        </MotionStaggerGrid>
      )}
    </div>
  );
}
