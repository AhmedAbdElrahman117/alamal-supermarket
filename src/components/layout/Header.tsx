"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import {
  Heart,
  Languages,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Package,
  ShoppingCart,
  Sun,
  User,
  X,
} from "lucide-react";
import logoImage from "../../../assets/logo.jpeg";
import { useAuth, useCart, useFavorites, useLocale } from "@/providers/AppProviders";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatInteger } from "@/lib/i18n/formatters";
import {
  MOTION_EASE,
  SPRING_SNAPPY,
  TransitionLink,
  startSafeViewTransition,
} from "@/components/motion/MotionPrimitives";

export function Header() {
  const pathname = usePathname();
  const { locale, t, toggleLocale } = useLocale();
  const { resolvedTheme, setTheme } = useTheme();
  const { isAuthenticated, isProfileComplete, profile, authEmail, signOut, openAuthPrompt } = useAuth();
  const { totalCount } = useCart();
  const { favoriteIds } = useFavorites();

  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [signOutDialogOpen, setSignOutDialogOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setProfileMenuOpen(false);
    setHoveredNav(null);
  }, [pathname]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const navItems = [
    { href: "/", label: t.navHome, active: pathname === "/" },
    {
      href: "/category/all",
      label: t.navCategories,
      active: pathname.startsWith("/category"),
    },
    { href: "/offers", label: t.navOffers, active: pathname.startsWith("/offers") },
    { href: "/about", label: t.navAbout, active: pathname === "/about" },
  ];

  const displayName =
    profile?.full_name?.split(/\s+/)[0] ||
    (authEmail ? authEmail.split("@")[0] : "");

  return (
    <header
      style={{ viewTransitionName: "site-header" }}
      className="sticky top-0 z-40 border-b border-outline bg-surface/92 backdrop-blur-md"
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <TransitionLink
          href="/"
          className="group flex shrink-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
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
              priority
              sizes="44px"
              className="scale-135 object-cover object-[50%_40%]"
            />
          </motion.span>
          <span className="flex flex-col">
            <span className="whitespace-nowrap font-display text-base font-bold leading-tight text-ink transition-colors group-hover:text-brand sm:text-lg">
              {t.brandName}
            </span>
            <span className="hidden whitespace-nowrap text-xs text-subtle sm:block md:hidden xl:block">
              {t.brandTagline}
            </span>
          </span>
        </TransitionLink>

        {/* Desktop Nav with Animated Sliding Hover & Active Pills */}
        <LayoutGroup id="header-nav">
          <nav
            aria-label="Primary navigation"
            onMouseLeave={() => setHoveredNav(null)}
            className="hidden items-center gap-1 md:flex"
          >
            {navItems.map((item) => {
              const isHovered = hoveredNav === item.href;
              return (
                <TransitionLink
                  key={item.href}
                  href={item.href}
                  onMouseEnter={() => setHoveredNav(item.href)}
                  className={`relative rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                    item.active ? "text-brand-strong" : "text-muted hover:text-ink"
                  }`}
                >
                  {/* Sliding hover highlight pill */}
                  {isHovered && !item.active && (
                    <motion.span
                      layoutId="nav-hover-pill"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 -z-10 rounded-xl border border-brand/20 bg-surface-raised shadow-xs"
                    />
                  )}

                  {/* Sliding active tab pill */}
                  {item.active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 -z-10 rounded-xl bg-brand-tint"
                    />
                  )}

                  <span className="relative z-10">{item.label}</span>

                  {/* Sliding active bottom indicator */}
                  {item.active && (
                    <motion.span
                      layoutId="nav-active-bar"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-brand"
                    />
                  )}
                </TransitionLink>
              );
            })}
          </nav>
        </LayoutGroup>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Bilingual EN / AR Toggle */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.04, y: -1 }}
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            onClick={() => startSafeViewTransition(() => toggleLocale())}
            aria-label={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-outline bg-surface-raised px-3 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
          >
            <Languages className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>{locale === "ar" ? "EN" : "العربية"}</span>
          </motion.button>

          {/* Theme Toggle with View Transition */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.06, y: -1 }}
            whileTap={{ scale: 0.92 }}
            transition={SPRING_SNAPPY}
            onClick={() =>
              startSafeViewTransition(() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              )
            }
            aria-label="Toggle color theme"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-outline bg-surface-raised text-ink transition-colors hover:border-brand hover:text-brand"
          >
            <AnimatePresence mode="wait" initial={false}>
              {mounted && resolvedTheme === "dark" ? (
                <motion.span
                  key="sun"
                  initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
                  transition={{ duration: 0.2, ease: MOTION_EASE }}
                >
                  <Sun className="h-4 w-4" aria-hidden="true" />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={{ rotate: 90, scale: 0.5, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: -90, scale: 0.5, opacity: 0 }}
                  transition={{ duration: 0.2, ease: MOTION_EASE }}
                >
                  <Moon className="h-4 w-4" aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          {/* Unified Favorites Button / Link */}
          {isAuthenticated ? (
            <motion.div
              whileHover={{ scale: 1.06, y: -1 }}
              whileTap={{ scale: 0.93 }}
              transition={SPRING_SNAPPY}
            >
              <TransitionLink
                href="/favorites"
                aria-label={t.navFavorites}
                className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                  pathname === "/favorites"
                    ? "border-heart/50 bg-heart/10 text-heart"
                    : "border-outline bg-surface-raised text-ink hover:border-heart/60 hover:text-heart"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${favoriteIds.size > 0 ? "fill-heart text-heart" : ""}`}
                  aria-hidden="true"
                />
                <AnimatePresence>
                  {favoriteIds.size > 0 && (
                    <motion.span
                      key={favoriteIds.size}
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={SPRING_SNAPPY}
                      className="ltr-isolate absolute -inset-e-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-heart px-1 font-mono text-[10px] font-bold text-white"
                    >
                      {formatInteger(favoriteIds.size)}
                    </motion.span>
                  )}
                </AnimatePresence>
              </TransitionLink>
            </motion.div>
          ) : (
            <motion.button
              type="button"
              whileHover={{ scale: 1.06, y: -1 }}
              whileTap={{ scale: 0.93 }}
              transition={SPRING_SNAPPY}
              onClick={() => openAuthPrompt("favorite", "/favorites")}
              aria-label={t.navFavorites}
              className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-outline bg-surface-raised text-ink transition-colors hover:border-heart/60 hover:text-heart"
            >
              <Heart className="h-4 w-4" aria-hidden="true" />
            </motion.button>
          )}

          {/* Cart Button */}
          <motion.div
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
          >
            <TransitionLink
              href="/cart"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-3.5 text-sm font-semibold text-white shadow-xs transition hover:brightness-105 hover:shadow-[0_6px_18px_-6px_color-mix(in_srgb,var(--brand)_65%,transparent)]"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.navCart}</span>
              <motion.span
                key={totalCount}
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                transition={SPRING_SNAPPY}
                className="ltr-isolate inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/22 px-1.5 font-mono text-xs font-bold text-white"
              >
                {formatInteger(totalCount)}
              </motion.span>
            </TransitionLink>
          </motion.div>

          {/* Auth / Account Menu */}
          {isAuthenticated ? (
            <div ref={profileMenuRef} className="relative hidden sm:block">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => setProfileMenuOpen((open) => !open)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-outline bg-surface-raised px-3 text-sm font-semibold text-ink transition-colors hover:border-brand"
              >
                <User className="h-4 w-4 text-brand" aria-hidden="true" />
                <span className="max-w-28 truncate">{displayName || t.navProfile}</span>
              </motion.button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: -8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.96 }}
                    transition={{ duration: 0.18, ease: MOTION_EASE }}
                    className="absolute inset-e-0 mt-2 w-52 origin-top-right overflow-hidden rounded-2xl border border-outline bg-surface p-1.5 shadow-xl"
                  >
                    {!isProfileComplete && (
                      <TransitionLink
                        href="/auth/complete-profile"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl bg-brand-tint px-3 py-2.5 text-sm font-semibold text-brand-strong transition-transform hover:translate-x-0.5"
                      >
                        <User className="h-4 w-4" aria-hidden="true" />
                        <span>{t.completeProfileTitle}</span>
                      </TransitionLink>
                    )}
                    <TransitionLink
                      href="/profile"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:translate-x-0.5 hover:bg-surface-raised"
                    >
                      <User className="h-4 w-4 text-muted" aria-hidden="true" />
                      <span>{t.navProfile}</span>
                    </TransitionLink>
                    <TransitionLink
                      href="/orders"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:translate-x-0.5 hover:bg-surface-raised"
                    >
                      <Package className="h-4 w-4 text-muted" aria-hidden="true" />
                      <span>{t.navOrders}</span>
                    </TransitionLink>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setSignOutDialogOpen(true);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-sm font-medium text-danger transition hover:translate-x-0.5 hover:bg-danger-tint/40"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>{t.navLogout}</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <motion.div
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              className="hidden sm:block"
            >
              <TransitionLink
                href="/auth/login"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-outline bg-surface-raised px-3.5 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
              >
                <LogIn className="h-4 w-4 text-brand" aria-hidden="true" />
                <span>{t.navLogin}</span>
              </TransitionLink>
            </motion.div>
          )}

          {/* Mobile Drawer Trigger */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.92 }}
            transition={SPRING_SNAPPY}
            onClick={() => setMobileOpen((open) => !open)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-outline bg-surface-raised text-ink md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </motion.button>
        </div>
      </div>

      {/* Mobile Nav Drawer with AnimatePresence */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: MOTION_EASE }}
            className="overflow-hidden border-t border-outline bg-surface px-4 md:hidden"
          >
            <div className="flex flex-col gap-1 py-3">
              {navItems.map((item, idx) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04, duration: 0.22, ease: MOTION_EASE }}
                >
                  <TransitionLink
                    href={item.href}
                    className={`block rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      item.active ? "bg-brand-tint text-brand-strong" : "text-ink hover:bg-surface-raised"
                    }`}
                  >
                    {item.label}
                  </TransitionLink>
                </motion.div>
              ))}
              {isAuthenticated ? (
                <>
                  <TransitionLink
                    href={isProfileComplete ? "/profile" : "/auth/complete-profile"}
                    className="rounded-xl px-3 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-raised"
                  >
                    {isProfileComplete ? t.navProfile : t.completeProfileTitle}
                  </TransitionLink>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      setSignOutDialogOpen(true);
                    }}
                    className="cursor-pointer rounded-xl px-3 py-2.5 text-start text-sm font-semibold text-danger transition hover:bg-danger-tint/40"
                  >
                    {t.navLogout}
                  </button>
                </>
              ) : (
                <TransitionLink
                  href="/auth/login"
                  className="rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-strong transition hover:bg-brand-tint"
                >
                  {t.navLogin}
                </TransitionLink>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={signOutDialogOpen}
        title={t.signOutConfirmTitle}
        description={t.signOutConfirmBody}
        confirmLabel={t.navLogout}
        cancelLabel={t.cancel}
        danger
        onConfirm={() => {
          setSignOutDialogOpen(false);
          void signOut();
        }}
        onCancel={() => setSignOutDialogOpen(false)}
      />
    </header>
  );
}
