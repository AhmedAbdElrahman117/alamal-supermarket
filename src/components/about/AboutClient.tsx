"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BadgePercent,
  Clock,
  CreditCard,
  Globe,
  Leaf,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  ShoppingBasket,
  Tag,
  Truck,
} from "lucide-react";
import type { CategoryRow } from "@/lib/catalog/types";
import { interpolate } from "@/lib/i18n/formatters";
import { useLocale } from "@/providers/AppProviders";

export function AboutClient({ categories }: { categories: CategoryRow[] }) {
  const { locale, t } = useLocale();

  const benefits = [
    { icon: Truck, title: t.aboutBenefit1Title, desc: t.aboutBenefit1Desc },
    { icon: ShieldCheck, title: t.aboutBenefit2Title, desc: t.aboutBenefit2Desc },
    { icon: BadgePercent, title: t.aboutBenefit3Title, desc: t.aboutBenefit3Desc },
    { icon: CreditCard, title: t.aboutBenefit4Title, desc: t.aboutBenefit4Desc },
    { icon: Leaf, title: t.aboutBenefit5Title, desc: t.aboutBenefit5Desc },
    { icon: Globe, title: t.aboutBenefit6Title, desc: t.aboutBenefit6Desc },
  ];

  return (
    <div className="space-y-14">
      {/* 1. Who We Are Hero */}
      <section
        aria-labelledby="about-hero-heading"
        className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-outline bg-surface p-6 sm:p-10 lg:grid-cols-12"
      >
        <div className="space-y-5 lg:col-span-7">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-tint px-3.5 py-1.5 text-xs font-semibold text-brand-strong">
            <ShoppingBasket className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>{t.aboutBadge}</span>
          </span>

          <h1
            id="about-hero-heading"
            className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl sm:leading-tight"
          >
            {t.aboutHeroTitle}
          </h1>

          <p className="text-sm leading-relaxed text-muted sm:text-base">{t.aboutHeroSubtitle}</p>

          <div className="rounded-2xl border border-outline bg-surface-raised p-4">
            <h2 className="font-display text-sm font-bold text-ink">{t.aboutMissionTitle}</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
              {t.aboutMissionBody}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/category/all"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:brightness-105"
            >
              <span>{t.heroPrimaryCta}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
            <Link
              href="/offers"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-outline bg-surface-raised px-5 py-3 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand"
            >
              <Tag className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>{t.heroSecondaryCta}</span>
            </Link>
          </div>
        </div>

        <div className="relative aspect-4/3 overflow-hidden rounded-2xl border border-outline bg-surface-raised lg:col-span-5">
          <Image
            src="https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=1200&q=80"
            alt={t.aboutHeroTitle}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 42vw"
            className="object-cover"
          />
        </div>
      </section>

      {/* 2. Benefits / Why Shop With Us */}
      <section aria-labelledby="about-benefits-heading" className="space-y-6">
        <div>
          <h2
            id="about-benefits-heading"
            className="font-display text-2xl font-bold text-ink sm:text-3xl"
          >
            {t.aboutBenefitsTitle}
          </h2>
          <p className="mt-1 text-sm text-muted">{t.aboutBenefitsSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map(({ icon: Icon, title, desc }) => (
            <article key={title} className="glow-card rounded-2xl p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-bold text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 3. What We Offer (Supermarket Aisles) */}
      {categories.length > 0 && (
        <section aria-labelledby="about-offer-heading" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                id="about-offer-heading"
                className="font-display text-2xl font-bold text-ink sm:text-3xl"
              >
                {t.aboutOfferTitle}
              </h2>
              <p className="mt-1 text-sm text-muted">{t.aboutOfferSubtitle}</p>
            </div>
            <Link
              href="/category/all"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-strong hover:underline"
            >
              <span>{t.viewAll}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                className="glow-card group flex flex-col overflow-hidden rounded-2xl p-2.5"
              >
                <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl bg-surface-raised">
                  {cat.image_url && (
                    <Image
                      src={cat.image_url}
                      alt={locale === "ar" ? cat.name_ar : cat.name_en}
                      fill
                      sizes="(max-width: 640px) 50vw, 180px"
                      className="object-cover transition duration-300 group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="p-2 pt-2.5">
                  <h3 className="line-clamp-2 font-display text-sm font-bold text-ink group-hover:text-brand">
                    {locale === "ar" ? cat.name_ar : cat.name_en}
                  </h3>
                  <p className="mt-1 text-xs text-subtle">
                    {interpolate(t.itemsCountLabel, { count: cat.products_count })}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4. Contact Info (Zero Maps / Text & Direct Channels Only) */}
      <section aria-labelledby="about-contact-heading" className="space-y-6">
        <div>
          <h2
            id="about-contact-heading"
            className="font-display text-2xl font-bold text-ink sm:text-3xl"
          >
            {t.aboutContactTitle}
          </h2>
          <p className="mt-1 text-sm text-muted">{t.aboutContactSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <a
            href="tel:+201001234567"
            className="glow-card flex flex-col justify-between rounded-2xl p-5"
          >
            <div>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-sm font-bold text-ink">
                {t.aboutContactPhoneTitle}
              </h3>
              <p className="mt-1 text-xs text-muted">{t.aboutContactPhoneDesc}</p>
            </div>
            <p className="ltr-isolate mt-4 font-mono text-sm font-bold text-brand-strong">
              +20 100 123 4567
            </p>
          </a>

          <a
            href="https://wa.me/201001234567"
            target="_blank"
            rel="noopener noreferrer"
            className="glow-card flex flex-col justify-between rounded-2xl p-5"
          >
            <div>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-success-tint text-success">
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-sm font-bold text-ink">
                {t.aboutContactWhatsappTitle}
              </h3>
              <p className="mt-1 text-xs text-muted">{t.aboutContactWhatsappDesc}</p>
            </div>
            <p className="ltr-isolate mt-4 font-mono text-sm font-bold text-success">
              0100 123 4567
            </p>
          </a>

          <a
            href="mailto:support@elamalmarket.eg"
            className="glow-card flex flex-col justify-between rounded-2xl p-5"
          >
            <div>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-sm font-bold text-ink">
                {t.aboutContactEmailTitle}
              </h3>
              <p className="mt-1 text-xs text-muted">{t.aboutContactEmailDesc}</p>
            </div>
            <p className="ltr-isolate mt-4 truncate font-mono text-sm font-bold text-brand-strong">
              support@elamalmarket.eg
            </p>
          </a>

          <article className="glow-card flex flex-col justify-between rounded-2xl p-5">
            <div>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-sm font-bold text-ink">
                {t.aboutContactHoursTitle}
              </h3>
              <p className="mt-1 text-xs text-muted">{t.aboutContactHoursDesc}</p>
            </div>
            <p className="mt-4 text-xs font-bold text-ink">{t.aboutContactHoursValue}</p>
          </article>
        </div>
      </section>
    </div>
  );
}
