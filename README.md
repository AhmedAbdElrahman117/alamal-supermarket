<div align="center">

# 🛒 El Amal Market — الأمل ماركت

**Egypt's Fast Online Supermarket • سوبر ماركت مصر السريع أونلاين**

A full-stack Egyptian supermarket e-commerce web application built with **Next.js 16 (App Router, TypeScript)**, semantic **HTML5**, **Tailwind CSS v4**, **`next-themes`**, and **Supabase (PostgreSQL, Auth, RLS & RPCs)** — featuring bilingual **English / Arabic RTL**, **EGP / ج.م** pricing, strict 3-layer authenticated checkout, and gateway-ready **Egyptian E-Wallet & Card** payments.

[![Next.js 16](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](#)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](#)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](#)
[![i18n](https://img.shields.io/badge/Bilingual-EN_%2B_AR_RTL-0ea5e9?style=for-the-badge)](#)

</div>

---

## ✨ Key Features

- **Egyptian Supermarket Catalog (EGP / ج.م)**: 6 aisles (`Dairy & Eggs`, `Pantry & Grains`, `Tea, Coffee & Beverages`, `Snacks & Bakery`, `Fresh Produce, Meat & Poultry`, `Household & Personal Care`) stocked with 36 popular Egyptian brands (`Juhayna`, `Domty`, `Almarai`, `Lamar`, `Obour Land`, `El Doha`, `Regina`, `Crystal`, `Harvest`, `Wadi Food`, `El Arosa`, `Lipton`, `Abu Auf`, `Spiro Spathis`, `V7`, `Schweppes`, `Nestle Pure Life`, `Chipsy`, `Tiger`, `Molto`, `Todo`, `Bisco Misr`, `Wataniya`, `Persil`, `Ariel`, `Pril`, `Fine`, `Dettol`) plus active scheduled flash offers.
- **Dual-Theme & Bilingual RTL Design System**: Flicker-free Light (`#F6FAFF`) and Dark (`#0F1418`) modes via Tailwind CSS v4 `@theme` tokens + `next-themes`, Sky `#0EA5E9` brand accents, glowing hover cards, diagonal red corner discount ribbons (`-15% OFF`), Grid/List view toggle, shimmer skeletons, and full English / Arabic RTL mirroring with Western digits.
- **Two-Step Google OAuth & Strict 3-Layer Auth Gating**:
  - Guests can browse aisles, products, offers, and reviews, and build a local cart.
  - Buying (`/checkout`), `/orders`, `/profile`, `/favorites`, and submitting reviews are strictly enforced across **UI modals/redirects**, **Next.js 16 `src/proxy.ts` + Server Actions**, and **PostgreSQL RLS + `create_order` RPC**.
  - First-time Google OAuth users missing a `public.users` row are routed automatically to `/auth/complete-profile` to provide a validated Egyptian mobile number (`010`/`011`/`012`/`015`).
- **Gateway-Ready Egyptian Checkout & Payments**:
  - Text-only Egyptian delivery form (Governorate, City/District, Street/Building/Apt, Recipient Phone, Notes — zero maps or geolocation).
  - **Vodafone Cash (`010`)**, **Orange Cash (`012`)**, **e& Money (`011`)**, and **Credit / Debit / Meeza Card** (live Visa/Mastercard/Meeza BIN detection + Luhn validation; raw PAN/CVV never stored).
  - Decoupled `PaymentGatewayAdapter` (`src/lib/payments/`) + `/api/payments/initiate` & `/api/payments/webhook` Route Handlers ready to drop in **Paymob**, **Fawry**, or **Kashier** with zero UI refactoring.
- **1-Hour `localStorage` Catalog Cache**:
  - Two-tier L1 `Map` + L2 `localStorage` cache (`elamal_cache_v1:*`, `ttlMs: 3600000`) with SSR guards, corrupt-JSON self-healing, LRU quota eviction, automatic purge of user-scoped keys on `SIGNED_OUT` / `SIGNED_IN` / user mismatch, and mutation invalidation on toggle favorite, review write, order placement, and stock errors.
- **Lean Domain Scope**: Zero analytics tables/trackers, zero maps/geolocation, zero DB themes table, and a single unified `public.favorites` table.

---

## 🗄️ Supabase Database Schema (`public`)

| Table | Purpose & Key Safety Guarantees |
| :--- | :--- |
| `users` | Customer profile (`id` FK → `auth.users(id) ON DELETE CASCADE`, `full_name`, `email`, `phone NOT NULL UNIQUE`). |
| `categories` | Supermarket aisles with trigger-maintained `products_count` (cascade-safe). |
| `products` | Bilingual products with `price_egp`, `sale_price_egp`, `unit_label`, `stock_quantity`, trigger-maintained `rating_avg` & `reviews_count`, and `pg_trgm` GIN search indexes. |
| `offers` | Scheduled flash deals (`starts_at`, `ends_at`, `discount_percent` / `discount_amount`) linked to a product or category. |
| `product_reviews` | 1–5 star verified customer reviews (`UNIQUE (product_id, user_id)`, `ON DELETE CASCADE`). |
| `favorites` | Single unified product favorites table (`UNIQUE (user_id, product_id)`, `ON DELETE CASCADE`). |
| `orders` & `order_items` | Server-authoritative orders created exclusively via `public.create_order` RPC (locks stock `FOR UPDATE`, applies active discounts, computes delivery fee `35 EGP` / free at `>= 500 EGP`). |

---

## 🗺️ Routes

| Route | Access | Description |
| :--- | :--- | :--- |
| `/` | Public | Home hero, 6 aisles, active flash offers, popular Egyptian products |
| `/category/[slug]` | Public | Aisle catalog with search, sort, and persisted Grid/List toggle (`slug=all` for all aisles) |
| `/product/[slug]` | Public | Product detail, red discount ribbon, stock status, Buy Now, and customer reviews |
| `/offers` | Public | Scheduled flash offers & discounted products |
| `/cart` | Public | Shopping cart with EGP summary, free delivery progress, and confirmation modals |
| `/checkout` | **Auth + Complete Profile** | Egyptian delivery form + E-Wallet / Card payment selector |
| `/orders` & `/orders/[id]` | **Auth + Complete Profile** | Order history & confirmation receipt |
| `/favorites` | **Auth + Complete Profile** | Unified saved products |
| `/profile` | **Auth + Complete Profile** | Edit customer name and Egyptian phone number |
| `/auth/*` | Public / Flow-Guarded | `login`, `signup`, `callback` (PKCE), `complete-profile`, `forgot-password`, `reset-password` |
| `/api/payments/*` | Auth / Webhook | `initiate` and `webhook` gateway-ready Next.js Route Handlers |

---

## 🚀 Getting Started

### 1. Environment Variables
Copy `.env.example` to `.env.local` and configure your Supabase project credentials:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
PAYMENT_PROVIDER=stub
```

### 2. Install & Run Locally
```bash
npm install
npm run dev
```
Open **`http://localhost:3000`**.

### 3. Production Build & Typecheck
```bash
npm run typecheck
npm run build
npm run start
```

### 4. Enabling Google OAuth & Live Egyptian Payment Gateways
- **Google OAuth**: In **Supabase Dashboard → Authentication → Providers → Google**, enable Google and add `http://localhost:3000/auth/callback` (plus your production domain callback) to Redirect URLs.
- **Paymob / Fawry / Kashier**: Implement `PaymentGatewayAdapter` in `src/lib/payments/`, switch the factory in `src/lib/payments/index.ts` based on `PAYMENT_PROVIDER`, and add your provider's HMAC verification to `src/app/api/payments/webhook/route.ts`.
