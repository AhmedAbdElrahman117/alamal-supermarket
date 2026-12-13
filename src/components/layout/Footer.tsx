"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBasket } from "lucide-react";
import { useLocale } from "@/providers/AppProviders";

export function Footer() {
  const { t } = useLocale();

  return (
    <footer className="mt-16 border-t border-outline bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
            <ShoppingBasket className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-base font-bold text-ink">{t.brandName}</p>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-muted">
              {t.footerDescription}
            </p>
          </div>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4 text-sm font-medium text-muted">
          <Link href="/" className="transition hover:text-brand">
            {t.navHome}
          </Link>
          <Link href="/category/dairy-eggs" className="transition hover:text-brand">
            {t.navCategories}
          </Link>
          <Link href="/offers" className="transition hover:text-brand">
            {t.navOffers}
          </Link>
          <Link href="/about" className="transition hover:text-brand">
            {t.navAbout}
          </Link>
          <Link href="/favorites" className="transition hover:text-brand">
            {t.navFavorites}
          </Link>
          <Link href="/cart" className="transition hover:text-brand">
            {t.navCart}
          </Link>
        </nav>

        <p className="text-xs text-subtle">{t.footerRights}</p>
      </div>
    </footer>
  );
}
