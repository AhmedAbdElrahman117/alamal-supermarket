"use client";

import React from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { useLocale } from "@/providers/AppProviders";
import logoImage from "../../../assets/logo.jpeg";
import {
  MOTION_EASE,
  SPRING_SNAPPY,
  TransitionLink,
} from "@/components/motion/MotionPrimitives";

export function Footer() {
  const { t } = useLocale();

  const footerLinks = [
    { href: "/", label: t.navHome },
    { href: "/category/all", label: t.navCategories },
    { href: "/offers", label: t.navOffers },
    { href: "/about", label: t.navAbout },
    { href: "/favorites", label: t.navFavorites },
    { href: "/cart", label: t.navCart },
  ];

  return (
    <motion.footer
      style={{ viewTransitionName: "site-footer" }}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.4, ease: MOTION_EASE }}
      className="mt-16 border-t border-outline bg-surface"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <TransitionLink href="/" className="group flex items-start gap-3">
          <motion.span
            whileHover={{ rotate: -4, scale: 1.07 }}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_SNAPPY}
            className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-outline bg-[#fcfaf2] shadow-xs transition-shadow group-hover:border-brand group-hover:shadow-[0_0_16px_color-mix(in_srgb,var(--brand)_35%,transparent)]"
          >
            <Image
              src={logoImage}
              alt={t.brandName}
              fill
              sizes="44px"
              className="scale-[1.35] object-cover object-[50%_40%]"
            />
          </motion.span>
          <div>
            <p className="font-display text-base font-bold text-ink transition-colors group-hover:text-brand">
              {t.brandName}
            </p>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-muted">
              {t.footerDescription}
            </p>
          </div>
        </TransitionLink>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-2 text-sm font-medium text-muted">
          {footerLinks.map((link) => (
            <motion.div
              key={link.href}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
            >
              <TransitionLink
                href={link.href}
                className="group relative inline-flex rounded-lg px-2.5 py-1.5 transition-colors hover:bg-brand-tint/60 hover:text-brand-strong"
              >
                <span>{link.label}</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2.5 bottom-1 h-0.5 origin-left scale-x-0 rounded-full bg-brand transition-transform duration-200 ease-out group-hover:scale-x-100"
                />
              </TransitionLink>
            </motion.div>
          ))}
        </nav>

        <p className="text-xs text-subtle">{t.footerRights}</p>
      </div>
    </motion.footer>
  );
}
