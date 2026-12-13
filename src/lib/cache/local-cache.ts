/**
 * 30-Minute TTL Local Cache Layer for El Amal Market (الأمل ماركت)
 * 2-tier (L1 Map + L2 localStorage) pattern with instant prefix/catalog invalidation,
 * safely guarded for Next.js SSR, corrupted JSON, and QuotaExceededError.
 */

export const CACHE_PREFIX = "elamal_cache_v2:";
export const DEFAULT_CATALOG_TTL_MS = 30 * 60 * 1000; // 30 minutes (1,800,000 ms)
export const ORDERS_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const LAYOUT_PREF_KEY = "elamal_layout_pref_v1";
export const CART_STORAGE_KEY = "elamal_cart_v1";
export const LOCALE_STORAGE_KEY = "elamal_locale_v1";

interface CacheEnvelope<T> {
  data: T;
  timestamp: number;
  ttlMs: number;
}

const memoryCache = new Map<string, CacheEnvelope<unknown>>();

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isValidEnvelope<T>(entry: unknown): entry is CacheEnvelope<T> {
  if (!entry || typeof entry !== "object") return false;
  const candidate = entry as Partial<CacheEnvelope<T>>;
  if (typeof candidate.timestamp !== "number" || typeof candidate.ttlMs !== "number") {
    return false;
  }
  return Date.now() - candidate.timestamp < candidate.ttlMs;
}

function safeRemove(fullKey: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(fullKey);
  } catch {
    // Ignore storage errors
  }
}

function evictOldestCacheEntry(): boolean {
  if (!isBrowser()) return false;
  let oldestKey: string | null = null;
  let oldestTs = Infinity;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(CACHE_PREFIX)) continue;
      try {
        const parsed = JSON.parse(window.localStorage.getItem(k) || "");
        const ts = typeof parsed?.timestamp === "number" ? parsed.timestamp : 0;
        if (ts < oldestTs) {
          oldestTs = ts;
          oldestKey = k;
        }
      } catch {
        oldestKey = k;
        break;
      }
    }
    if (oldestKey) {
      window.localStorage.removeItem(oldestKey);
      memoryCache.delete(oldestKey);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function getCache<T>(key: string): T | null {
  const fullKey = `${CACHE_PREFIX}${key}`;
  const mem = memoryCache.get(fullKey);
  if (mem) {
    if (isValidEnvelope<T>(mem)) {
      return mem.data;
    }
    memoryCache.delete(fullKey);
    safeRemove(fullKey);
    return null;
  }

  if (!isBrowser()) return null;

  try {
    const raw = window.localStorage.getItem(fullKey);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isValidEnvelope<T>(parsed)) {
      memoryCache.set(fullKey, parsed);
      return parsed.data;
    }
    safeRemove(fullKey);
    return null;
  } catch {
    safeRemove(fullKey);
    return null;
  }
}

export function setCache<T>(key: string, data: T, ttlMs: number = DEFAULT_CATALOG_TTL_MS): T {
  const fullKey = `${CACHE_PREFIX}${key}`;
  const envelope: CacheEnvelope<T> = {
    data,
    timestamp: Date.now(),
    ttlMs,
  };
  memoryCache.set(fullKey, envelope);

  if (!isBrowser()) return data;

  const serialized = JSON.stringify(envelope);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      window.localStorage.setItem(fullKey, serialized);
      return data;
    } catch {
      if (!evictOldestCacheEntry()) break;
    }
  }
  return data;
}

export function invalidateCache(key: string): void {
  const fullKey = `${CACHE_PREFIX}${key}`;
  memoryCache.delete(fullKey);
  safeRemove(fullKey);
}

export function invalidateCachePrefix(prefix: string): void {
  const fullPrefix = `${CACHE_PREFIX}${prefix}`;
  for (const k of Array.from(memoryCache.keys())) {
    if (k.startsWith(fullPrefix)) {
      memoryCache.delete(k);
    }
  }
  if (!isBrowser()) return;
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(fullPrefix)) {
        window.localStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export function invalidateCatalogCache(): void {
  invalidateCachePrefix("categories:");
  invalidateCachePrefix("products:");
  invalidateCachePrefix("offers:");
}

export function purgeExpiredCache(): void {
  for (const [k, entry] of Array.from(memoryCache.entries())) {
    if (!isValidEnvelope(entry)) {
      memoryCache.delete(k);
    }
  }
  if (!isBrowser()) return;
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(CACHE_PREFIX)) continue;
      try {
        const parsed = JSON.parse(window.localStorage.getItem(k) || "");
        if (!isValidEnvelope(parsed)) {
          window.localStorage.removeItem(k);
        }
      } catch {
        window.localStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Purges user-scoped cached entries (favorites, profile, orders) on SIGNED_OUT,
 * SIGNED_IN, or user ID mismatch.
 */
export function purgeUserScopedCache(exceptUserId?: string): void {
  const userPrefix = `${CACHE_PREFIX}user:`;
  const keepPrefix = exceptUserId ? `${userPrefix}${exceptUserId}:` : null;

  for (const k of Array.from(memoryCache.keys())) {
    if (k.startsWith(userPrefix) && (!keepPrefix || !k.startsWith(keepPrefix))) {
      memoryCache.delete(k);
    }
  }
  if (!isBrowser()) return;
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(userPrefix) && (!keepPrefix || !k.startsWith(keepPrefix))) {
        window.localStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export function getLayoutPref(): "grid" | "list" {
  if (!isBrowser()) return "grid";
  try {
    return window.localStorage.getItem(LAYOUT_PREF_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

export function setLayoutPref(layout: "grid" | "list"): "grid" | "list" {
  if (!isBrowser()) return layout;
  try {
    window.localStorage.setItem(LAYOUT_PREF_KEY, layout);
  } catch {
    // Ignore
  }
  return layout;
}
