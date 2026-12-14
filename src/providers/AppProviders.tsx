"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { ThemeProvider } from "next-themes";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Clock, Heart, LogIn, RefreshCw, ShoppingBag, Star, Truck } from "lucide-react";
import { MOTION_EASE, SPRING_SNAPPY, ViewTransitionRouteSync, startSafeViewTransition } from "@/components/motion/MotionPrimitives";
import { LiveDiscountsProvider } from "@/providers/LiveDiscountsProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  CART_STORAGE_KEY,
  LOCALE_STORAGE_KEY,
  getCache,
  invalidateCache,
  purgeExpiredCache,
  purgeUserScopedCache,
  setCache,
} from "@/lib/cache/local-cache";
import { DICTIONARIES, type Dictionary, type Locale } from "@/lib/i18n/dictionaries";
import type { Database } from "@/lib/supabase/database.types";

export type CustomerProfile = Database["public"]["Tables"]["users"]["Row"];

export interface CartItem {
  productId: string;
  slug: string;
  brand: string;
  nameEn: string;
  nameAr: string;
  unitLabel: string;
  imageUrl: string;
  priceEgp: number;
  salePriceEgp: number | null;
  stockQuantity: number;
  quantity: number;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: "success" | "error" | "info";
}

interface AuthModalState {
  open: boolean;
  reason: "buy" | "favorite" | "review";
  nextPath: string;
}

interface LocaleContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  t: Dictionary;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
}

interface AuthContextValue {
  authUserId: string | null;
  authEmail: string | null;
  profile: CustomerProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isProfileComplete: boolean;
  refreshProfile: () => Promise<CustomerProfile | null>;
  signOut: () => Promise<void>;
  openAuthPrompt: (reason: "buy" | "favorite" | "review", nextPath?: string) => void;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotalEgp: number;
  discountEgp: number;
  deliveryFeeEgp: number;
  totalEgp: number;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  getQuantity: (productId: string) => number;
}

interface FavoritesContextValue {
  favoriteIds: Set<string>;
  isFavorite: (productId: string) => boolean;
  toggleFavorite: (productId: string) => Promise<boolean>;
  refreshFavorites: () => Promise<void>;
}

interface ToastContextValue {
  pushToast: (message: string, tone?: ToastItem["tone"]) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);
const AuthContext = createContext<AuthContextValue | null>(null);
const CartContext = createContext<CartContextValue | null>(null);
const FavoritesContext = createContext<FavoritesContextValue | null>(null);
const ToastContext = createContext<ToastContextValue | null>(null);

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used inside AppProviders");
  return ctx;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AppProviders");
  return ctx;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside AppProviders");
  return ctx;
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used inside AppProviders");
  return ctx;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside AppProviders");
  return ctx;
}

function loadCartSafe(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is CartItem =>
        entry &&
        typeof entry.productId === "string" &&
        typeof entry.nameEn === "string" &&
        typeof entry.priceEgp === "number" &&
        Number.isInteger(entry.quantity) &&
        entry.quantity >= 1
    );
  } catch {
    return [];
  }
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  // 1. Locale state (English / Arabic RTL)
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    purgeExpiredCache();
    try {
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (saved === "ar" || saved === "en") {
        setLocaleState(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const dir = locale === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // ignore
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => (prev === "ar" ? "en" : "ar"));
  }, []);

  const t = DICTIONARIES[locale];
  const dir: "ltr" | "rtl" = locale === "ar" ? "rtl" : "ltr";

  // 2. Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const pushToast = useCallback((message: string, tone: ToastItem["tone"] = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  // 3. Auth state & Two-Step Google OAuth profile check
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const lastUserIdRef = useRef<string | null>(null);

  const [authModal, setAuthModal] = useState<AuthModalState>({
    open: false,
    reason: "buy",
    nextPath: "/checkout",
  });

  const openAuthPrompt = useCallback(
    (reason: "buy" | "favorite" | "review", nextPath?: string) => {
      const target =
        nextPath ||
        (typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : "/");
      setAuthModal({ open: true, reason, nextPath: target });
    },
    []
  );

  const refreshProfile = useCallback(async (): Promise<CustomerProfile | null> => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (lastUserIdRef.current !== null) {
          purgeUserScopedCache();
          lastUserIdRef.current = null;
        }
        setAuthUserId(null);
        setAuthEmail(null);
        setProfile(null);
        return null;
      }

      if (lastUserIdRef.current && lastUserIdRef.current !== user.id) {
        purgeUserScopedCache(user.id);
      }
      lastUserIdRef.current = user.id;
      setAuthUserId(user.id);
      setAuthEmail(user.email ?? null);

      const cacheKey = `user:${user.id}:profile`;
      const { data: rows, error } = await supabase.rpc("login_customer");
      if (error) {
        setProfile(null);
        return null;
      }

      const row = Array.isArray(rows) ? (rows[0] ?? null) : (rows ?? null);
      if (row) {
        setCache(cacheKey, row);
        setProfile(row);
        return row;
      }

      invalidateCache(cacheKey);
      setProfile(null);
      return null;
    } catch {
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void refreshProfile();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        purgeUserScopedCache();
        lastUserIdRef.current = null;
        setAuthUserId(null);
        setAuthEmail(null);
        setProfile(null);
        setAuthLoading(false);
      } else if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "TOKEN_REFRESHED") {
        if (session?.user?.id) {
          purgeUserScopedCache(session.user.id);
        }
        void refreshProfile();
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [refreshProfile, supabase]);

  const signOut = useCallback(async () => {
    purgeUserScopedCache();
    await supabase.auth.signOut();
    setAuthUserId(null);
    setAuthEmail(null);
    setProfile(null);
    router.refresh();
    router.push("/");
  }, [router, supabase]);

  // 4. Cart state (localStorage persisted; preserved across guest -> login -> checkout)
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);

  useEffect(() => {
    setItems(loadCartSafe());
    setCartHydrated(true);
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, cartHydrated]);

  const addItem = useCallback(
    (incoming: Omit<CartItem, "quantity">, qty = 1) => {
      setItems((prev) => {
        const existing = prev.find((i) => i.productId === incoming.productId);
        const maxQty = Math.max(1, incoming.stockQuantity || 99);
        if (existing) {
          const nextQty = Math.min(maxQty, existing.quantity + qty);
          return prev.map((i) =>
            i.productId === incoming.productId ? { ...incoming, quantity: nextQty } : i
          );
        }
        return [...prev, { ...incoming, quantity: Math.min(maxQty, Math.max(1, qty)) }];
      });
    },
    []
  );

  const setQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId
          ? { ...i, quantity: Math.min(Math.max(1, quantity), Math.max(1, i.stockQuantity || 99)) }
          : i
      )
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const syncCartProductPrice = useCallback(
    (productId: string, priceEgp: number, salePriceEgp: number | null) => {
      setItems((prev) =>
        prev.some((i) => i.productId === productId)
          ? prev.map((i) =>
              i.productId === productId
                ? { ...i, priceEgp, salePriceEgp }
                : i
            )
          : prev
      );
    },
    []
  );

  const getQuantity = useCallback(
    (productId: string) => items.find((i) => i.productId === productId)?.quantity ?? 0,
    [items]
  );

  const cartTotals = useMemo(() => {
    let totalCount = 0;
    let subtotalEgp = 0;
    let discountedSubtotal = 0;
    for (const item of items) {
      totalCount += item.quantity;
      subtotalEgp += item.priceEgp * item.quantity;
      const effective = item.salePriceEgp && item.salePriceEgp < item.priceEgp
        ? item.salePriceEgp
        : item.priceEgp;
      discountedSubtotal += effective * item.quantity;
    }
    const discountEgp = Math.max(0, Math.round((subtotalEgp - discountedSubtotal) * 100) / 100);
    const deliveryFeeEgp =
      items.length === 0 ? 0 : discountedSubtotal >= 500 ? 0 : 35;
    const totalEgp = Math.round((discountedSubtotal + deliveryFeeEgp) * 100) / 100;
    return {
      totalCount,
      subtotalEgp: Math.round(subtotalEgp * 100) / 100,
      discountEgp,
      deliveryFeeEgp,
      totalEgp,
    };
  }, [items]);

  // 5. Unified Single Favorites state (authenticated customers only)
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());

  const refreshFavorites = useCallback(async () => {
    if (!authUserId || !profile) {
      setFavoriteIds(new Set());
      return;
    }
    const cacheKey = `user:${authUserId}:favorites`;
    const cached = getCache<string[]>(cacheKey);
    if (cached) {
      setFavoriteIds(new Set(cached));
    }
    const { data, error } = await supabase
      .from("favorites")
      .select("product_id")
      .eq("user_id", authUserId);
    if (!error && data) {
      const ids = data.map((row) => row.product_id);
      setCache(cacheKey, ids);
      setFavoriteIds(new Set(ids));
    }
  }, [authUserId, profile, supabase]);

  useEffect(() => {
    void refreshFavorites();
  }, [refreshFavorites]);

  const isFavorite = useCallback((productId: string) => favoriteIds.has(productId), [favoriteIds]);

  const toggleFavorite = useCallback(
    async (productId: string): Promise<boolean> => {
      if (!authUserId) {
        openAuthPrompt("favorite");
        return false;
      }
      if (!profile) {
        router.push("/auth/complete-profile");
        return false;
      }

      const currentlySaved = favoriteIds.has(productId);
      const nextSet = new Set(favoriteIds);
      if (currentlySaved) {
        nextSet.delete(productId);
      } else {
        nextSet.add(productId);
      }
      setFavoriteIds(nextSet);

      const cacheKey = `user:${authUserId}:favorites`;
      if (currentlySaved) {
        const { error } = await supabase
          .from("favorites")
          .delete()
          .eq("user_id", authUserId)
          .eq("product_id", productId);
        if (error) {
          setFavoriteIds(favoriteIds);
          pushToast(error.message, "error");
          return currentlySaved;
        }
        setCache(cacheKey, Array.from(nextSet));
        pushToast(t.removedFromFavoritesToast, "info");
        return false;
      } else {
        const { error } = await supabase
          .from("favorites")
          .insert({ user_id: authUserId, product_id: productId });
        if (error) {
          setFavoriteIds(favoriteIds);
          pushToast(error.message, "error");
          return currentlySaved;
        }
        setCache(cacheKey, Array.from(nextSet));
        pushToast(t.savedToFavoritesToast, "success");
        return true;
      }
    },
    [authUserId, favoriteIds, openAuthPrompt, profile, pushToast, router, supabase, t]
  );

  const localeValue = useMemo(
    () => ({ locale, dir, t, setLocale, toggleLocale }),
    [locale, dir, t, setLocale, toggleLocale]
  );

  const authValue = useMemo(
    () => ({
      authUserId,
      authEmail,
      profile,
      isLoading: authLoading,
      isAuthenticated: Boolean(authUserId),
      isProfileComplete: Boolean(authUserId && profile),
      refreshProfile,
      signOut,
      openAuthPrompt,
    }),
    [authEmail, authLoading, authUserId, openAuthPrompt, profile, refreshProfile, signOut]
  );

  const cartValue = useMemo(
    () => ({
      items,
      ...cartTotals,
      addItem,
      setQuantity,
      removeItem,
      clearCart,
      getQuantity,
    }),
    [addItem, cartTotals, clearCart, getQuantity, items, removeItem, setQuantity]
  );

  const favoritesValue = useMemo(
    () => ({
      favoriteIds,
      isFavorite,
      toggleFavorite,
      refreshFavorites,
    }),
    [favoriteIds, isFavorite, refreshFavorites, toggleFavorite]
  );

  const toastValue = useMemo(() => ({ pushToast }), [pushToast]);

  const modalTitle =
    authModal.reason === "favorite"
      ? t.authRequiredFavTitle
      : authModal.reason === "review"
        ? t.authRequiredReviewTitle
        : t.authRequiredBuyTitle;

  const modalSubtitle =
    authModal.reason === "favorite"
      ? t.authRequiredFavSubtitle
      : authModal.reason === "review"
        ? t.authRequiredReviewSubtitle
        : t.authRequiredBuySubtitle;

  const authModalRef = useRef<HTMLDivElement | null>(null);
  const authSignInBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!authModal.open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    authSignInBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setAuthModal((prev) => ({ ...prev, open: false }));
        return;
      }
      if (e.key === "Tab" && authModalRef.current) {
        const focusables = authModalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus();
    };
  }, [authModal.open]);

  return (
    <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange={false}>
      <MotionConfig reducedMotion="user">
      <LocaleContext.Provider value={localeValue}>
        <ToastContext.Provider value={toastValue}>
          <AuthContext.Provider value={authValue}>
            <CartContext.Provider value={cartValue}>
              <FavoritesContext.Provider value={favoritesValue}>
                <LiveDiscountsProvider onProductPriceChange={syncCartProductPrice}>
                  <ViewTransitionRouteSync />
                  {children}
                </LiveDiscountsProvider>

                {/* Accessible Auth-Required Modal with Account Benefits (Portaled to body) */}
                {typeof document !== "undefined" &&
                  createPortal(
                    <AnimatePresence>
                      {authModal.open && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
                          role="dialog"
                          aria-modal="true"
                          aria-labelledby="auth-required-title"
                          aria-describedby="auth-required-subtitle"
                          onClick={() => setAuthModal((prev) => ({ ...prev, open: false }))}
                        >
                          <motion.div
                            ref={authModalRef}
                            initial={{ opacity: 0, scale: 0.94, y: 16 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            transition={SPRING_SNAPPY}
                            className="w-full max-w-md rounded-2xl border border-outline bg-surface p-6 shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <motion.div
                              initial={{ scale: 0.7, rotate: -10 }}
                              animate={{ scale: 1, rotate: 0 }}
                              transition={SPRING_SNAPPY}
                              className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-tint text-brand"
                            >
                              {authModal.reason === "favorite" ? (
                                <Heart className="h-6 w-6 fill-heart text-heart" aria-hidden="true" />
                              ) : authModal.reason === "review" ? (
                                <Star className="h-6 w-6 fill-star text-star" aria-hidden="true" />
                              ) : (
                                <ShoppingBag className="h-6 w-6 text-brand" aria-hidden="true" />
                              )}
                            </motion.div>

                            <h2 id="auth-required-title" className="font-display text-xl font-bold text-ink">
                              {modalTitle}
                            </h2>
                            <p id="auth-required-subtitle" className="mt-1.5 text-sm leading-relaxed text-muted">
                              {modalSubtitle}
                            </p>

                            <ul className="mt-4 space-y-2.5 rounded-xl border border-outline bg-surface-raised p-3.5 text-xs leading-relaxed text-ink">
                              <li className="flex items-start gap-2.5">
                                <Heart className="mt-0.5 h-4 w-4 shrink-0 text-heart" aria-hidden="true" />
                                <span>{t.authBenefitFavorites}</span>
                              </li>
                              <li className="flex items-start gap-2.5">
                                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                                <span>{t.authBenefitCheckout}</span>
                              </li>
                              <li className="flex items-start gap-2.5">
                                <Star className="mt-0.5 h-4 w-4 shrink-0 text-star" aria-hidden="true" />
                                <span>{t.authBenefitReviews}</span>
                              </li>
                              <li className="flex items-start gap-2.5">
                                <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                                <span>{t.authBenefitSync}</span>
                              </li>
                            </ul>

                            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                              <motion.button
                                ref={authSignInBtnRef}
                                type="button"
                                whileHover={{ scale: 1.02, y: -1 }}
                                whileTap={{ scale: 0.97 }}
                                transition={SPRING_SNAPPY}
                                onClick={() => {
                                  const next = authModal.nextPath;
                                  setAuthModal((prev) => ({ ...prev, open: false }));
                                  startSafeViewTransition(() =>
                                    router.push(`/auth/login?next=${encodeURIComponent(next)}`)
                                  );
                                }}
                                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                              >
                                <LogIn className="h-4 w-4 text-white" aria-hidden="true" />
                                <span>{t.signInBtn}</span>
                              </motion.button>
                              <motion.button
                                type="button"
                                whileHover={{ scale: 1.02, y: -1 }}
                                whileTap={{ scale: 0.97 }}
                                transition={SPRING_SNAPPY}
                                onClick={() => setAuthModal((prev) => ({ ...prev, open: false }))}
                                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-outline bg-surface-raised px-4 py-3 text-sm font-semibold text-ink transition hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                              >
                                <Clock className="h-4 w-4 text-muted" aria-hidden="true" />
                                <span>{t.laterBtn}</span>
                              </motion.button>
                            </div>
                          </motion.div>
                        </motion.div>
                      )}
                    </AnimatePresence>,
                    document.body
                  )}

                {/* Live Toast Notifications Viewport */}
                <div
                  className="pointer-events-none fixed bottom-4 inset-e-4 z-50 flex flex-col gap-2"
                  role="status"
                  aria-live="polite"
                >
                  <AnimatePresence initial={false}>
                    {toasts.map((toast) => (
                      <motion.div
                        key={toast.id}
                        layout
                        initial={{ opacity: 0, y: 16, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.94 }}
                        transition={{ duration: 0.22, ease: MOTION_EASE }}
                        className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg ${
                          toast.tone === "success"
                            ? "border-success/30 bg-success-tint text-success"
                            : toast.tone === "error"
                              ? "border-danger/30 bg-danger-tint text-danger"
                              : "border-outline bg-surface text-ink"
                        }`}
                      >
                        {toast.message}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </FavoritesContext.Provider>
            </CartContext.Provider>
          </AuthContext.Provider>
        </ToastContext.Provider>
      </LocaleContext.Provider>
      </MotionConfig>
    </ThemeProvider>
  );
}
