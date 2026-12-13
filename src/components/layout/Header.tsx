"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Heart,
  Languages,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Package,
  ShoppingBasket,
  ShoppingCart,
  Sun,
  User,
  X,
} from "lucide-react";
import { useAuth, useCart, useFavorites, useLocale } from "@/providers/AppProviders";
import { formatInteger } from "@/lib/i18n/formatters";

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
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setProfileMenuOpen(false);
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
      href: "/category/dairy-eggs",
      label: t.navCategories,
      active: pathname.startsWith("/category"),
    },
    { href: "/offers", label: t.navOffers, active: pathname.startsWith("/offers") },
    { href: "/about", label: t.navAbout, active: pathname === "/about" },
    ...(isAuthenticated && isProfileComplete
      ? [{ href: "/orders", label: t.navOrders, active: pathname.startsWith("/orders") }]
      : []),
  ];

  const displayName =
    profile?.full_name?.split(/\s+/)[0] ||
    (authEmail ? authEmail.split("@")[0] : "");

  return (
    <header className="sticky top-0 z-40 border-b border-outline bg-surface/92 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand shadow-xs">
            <ShoppingBasket className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="font-display text-base font-bold leading-tight text-ink sm:text-lg">
              {t.brandName}
            </span>
            <span className="hidden text-xs text-subtle sm:block">{t.brandTagline}</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`relative rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                item.active
                  ? "bg-brand-tint text-brand-strong"
                  : "text-muted hover:bg-surface-raised hover:text-ink"
              }`}
            >
              {item.label}
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-brand"
                />
              )}
            </Link>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Bilingual EN / AR Toggle */}
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-outline bg-surface-raised px-3 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
          >
            <Languages className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>{locale === "ar" ? "EN" : "العربية"}</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label="Toggle color theme"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-outline bg-surface-raised text-ink transition hover:border-brand hover:text-brand"
          >
            {mounted && resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Unified Favorites Button / Link */}
          {isAuthenticated ? (
            <Link
              href="/favorites"
              aria-label={t.navFavorites}
              className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                pathname === "/favorites"
                  ? "border-heart/50 bg-heart/10 text-heart"
                  : "border-outline bg-surface-raised text-ink hover:border-heart/60 hover:text-heart"
              }`}
            >
              <Heart
                className={`h-4 w-4 ${favoriteIds.size > 0 ? "fill-heart text-heart" : ""}`}
                aria-hidden="true"
              />
              {favoriteIds.size > 0 && (
                <span className="ltr-isolate absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-heart px-1 font-mono text-[10px] font-bold text-white">
                  {formatInteger(favoriteIds.size)}
                </span>
              )}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openAuthPrompt("favorite", "/favorites")}
              aria-label={t.navFavorites}
              className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-outline bg-surface-raised text-ink transition hover:border-heart/60 hover:text-heart"
            >
              <Heart className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {/* Cart Button */}
          <Link
            href="/cart"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-3.5 text-sm font-semibold text-white shadow-xs transition hover:brightness-105"
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.navCart}</span>
            <span className="ltr-isolate inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/22 px-1.5 font-mono text-xs font-bold text-white">
              {formatInteger(totalCount)}
            </span>
          </Link>

          {/* Auth / Account Menu */}
          {isAuthenticated ? (
            <div ref={profileMenuRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((open) => !open)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-outline bg-surface-raised px-3 text-sm font-semibold text-ink transition hover:border-brand"
              >
                <User className="h-4 w-4 text-brand" aria-hidden="true" />
                <span className="max-w-28 truncate">{displayName || t.navProfile}</span>
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute end-0 mt-2 w-52 overflow-hidden rounded-2xl border border-outline bg-surface p-1.5 shadow-xl"
                >
                  {!isProfileComplete && (
                    <Link
                      href="/auth/complete-profile"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl bg-brand-tint px-3 py-2.5 text-sm font-semibold text-brand-strong"
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                      <span>{t.completeProfileTitle}</span>
                    </Link>
                  )}
                  <Link
                    href="/profile"
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-surface-raised"
                  >
                    <User className="h-4 w-4 text-muted" aria-hidden="true" />
                    <span>{t.navProfile}</span>
                  </Link>
                  <Link
                    href="/orders"
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-surface-raised"
                  >
                    <Package className="h-4 w-4 text-muted" aria-hidden="true" />
                    <span>{t.navOrders}</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void signOut()}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-sm font-medium text-danger hover:bg-danger-tint/40"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{t.navLogout}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/auth/login"
              className="hidden h-10 items-center gap-1.5 rounded-xl border border-outline bg-surface-raised px-3.5 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand sm:inline-flex"
            >
              <LogIn className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>{t.navLogin}</span>
            </Link>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-outline bg-surface-raised text-ink md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-outline bg-surface px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  item.active ? "bg-brand-tint text-brand-strong" : "text-ink hover:bg-surface-raised"
                }`}
              >
                {item.label}
              </Link>
            ))}
            {isAuthenticated ? (
              <>
                <Link
                  href={isProfileComplete ? "/profile" : "/auth/complete-profile"}
                  className="rounded-xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-surface-raised"
                >
                  {isProfileComplete ? t.navProfile : t.completeProfileTitle}
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="cursor-pointer rounded-xl px-3 py-2.5 text-start text-sm font-semibold text-danger hover:bg-danger-tint/40"
                >
                  {t.navLogout}
                </button>
              </>
            ) : (
              <Link
                href="/auth/login"
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-strong hover:bg-brand-tint"
              >
                {t.navLogin}
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
