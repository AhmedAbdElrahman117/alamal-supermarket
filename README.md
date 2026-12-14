<div align="center">

<img src="./assets/logo.jpeg" alt="El Amal Market Logo" width="110" style="border-radius: 20px;" />

# El Amal Market — الأمل ماركت

**Egypt's Fast Online Supermarket • سوبر ماركت مصر السريع أونلاين**

A production-ready, full-stack Egyptian supermarket e-commerce web application built with **Next.js 16 (App Router, React 19, TypeScript)**, **Tailwind CSS v4**, **Motion (`motion/react`)**, **View Transitions API**, **Cloudinary**, and **Supabase (PostgreSQL, Auth, RLS, RPCs, Realtime Streams & Edge Functions)**.

[![Next.js 16](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React_19-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Motion](https://img.shields.io/badge/Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)](https://motion.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white)](https://cloudinary.com/)
[![Bilingual](https://img.shields.io/badge/Bilingual-EN_%2B_AR_RTL-0ea5e9?style=for-the-badge)](#)

[Features](#-key-features) • [Architecture](#-system-architecture) • [Database & Realtime](#-supabase-database--realtime) • [Routes & APIs](#-routes--api-endpoints) • [Seeder](#-cloudinary-real-photo-catalog-seeder) • [Getting Started](#-getting-started)

</div>

---

## ✨ Key Features

| Area | Highlights |
| :--- | :--- |
| **🛍️ 20-Category Egyptian Catalog** | 20 full Egyptian supermarket categories stocked with real Egyptian brands (`Juhayna`, `Domty`, `Obour Land`, `El Doha`, `Regina`, `Crystal`, `El Arosa`, `Lipton`, `Abu Auf`, `V7`, `Spiro Spathis`, `Chipsy`, `Molto`, `Todo`, `Bisco Misr`, `Persil`, `Ariel`, `Pril`, `Fine`, `Dettol`, `Cerelac`, etc.), server-backed **20-items-per-page pagination**, 300ms debounced search, sort, Grid/List switcher, and `is_visible` moderation flag. |
| **🎞️ Whole-Card Sliding Home Banners** | Database-driven picture-only carousel (`public.banners`) with optional internal/external `redirect_url`, 3-panel peek layout on desktop/tablet, whole-card horizontal Motion slide track, touch swipe, RTL mirroring, and Light/Dark adaptation. |
| **⚡ 30-Min Cache + Realtime Streams** | 2-tier client cache (`Map` + `localStorage`, 30-min TTL) + Next.js 30-min tagged server cache (`revalidate: 1800`) paired with **Supabase Realtime (`postgres_changes`)** on `offers`, `products`, and `banners` + exact-second expiry timers so expired discounts disappear live across Home, Products, Offers, Favorites, Product Detail, and Cart. |
| **🔐 Auth, 3-Zone Maps & Account Deletion** | Email/Password + Two-Step Google OAuth (PKCE), smart phone pre-fill from sign-up, **Google Maps location picker** validating delivery inside **Cairo, Alexandria, and Beni Suef only**, saved address auto-prefilled at Checkout, and permanent **Delete Account** via a JWT-verified admin **Supabase Edge Function** (`delete-account`) that preserves historical orders (`ON DELETE SET NULL`). |
| **💳 Gateway-Ready Egyptian Checkout** | **Vodafone Cash (`010`)**, **Orange Cash (`012`)**, **e& Money (`011`)**, and **Visa / Mastercard / Meeza** cards (live BIN detection + Luhn check; raw PAN/CVV never stored). Clean `PaymentGatewayAdapter` ready for **Paymob / Fawry / Kashier** with zero UI refactoring. |
| **🎨 Motion + View Transitions + Full RTL** | Animated sliding navbar hover/active pills (`layoutId`), smooth Light/Dark & EN/AR View Transitions, portaled full-screen focus-trapped dialogs (`ConfirmDialog` & Auth Benefits modal), clamped 1-line card titles / 2-line descriptions, and natural Egyptian Arabic RTL mirroring with Western digits. |

---

## 🏗️ System Architecture

```mermaid
flowchart TB
  subgraph Client["Next.js 16 App Router (Client & RSC)"]
    UI["Pages & Motion Components\n(Home, Products, Offers, Favorites, Cart, Checkout, Profile, About)"]
    Cache["30-Min 2-Tier Cache\n(L1 Map + L2 localStorage)"]
    RT["LiveDiscountsProvider\n(Supabase Realtime + Expiry Timer)"]
    Proxy["src/proxy.ts\n(0ms Public Fast Path • Auth Guard on Protected Routes)"]
  end

  subgraph Backend["Supabase (PostgreSQL + Auth + Edge Functions)"]
    DB[("PostgreSQL + RLS\nusers, categories, products, offers,\nbanners, favorites, product_reviews,\norders, order_items")]
    RPC["RPCs\nlogin_customer • sign_in_customer\ncreate_order • attach_payment_reference"]
    Stream["Supabase Realtime\n(offers, products, banners)"]
    Edge["Edge Function: delete-account\n(JWT Verified + Admin Service Role)"]
  end

  subgraph Media["Media & Payments"]
    Cloud["Cloudinary CDN\n(f_auto,q_auto WebP/AVIF)"]
    Pay["PaymentGatewayAdapter\n(Stub → Paymob / Fawry / Kashier)"]
  end

  UI <--> Cache
  UI --> Proxy --> DB
  UI --> RPC --> DB
  Stream --> RT --> UI
  UI --> Edge --> DB
  UI --> Cloud
  UI --> Pay
```

---

## 🔍 Deep-Dive Technical Details

<details>
<summary><strong>1. All 20 Egyptian Supermarket Categories</strong></summary>

1. **Dairy & Eggs** (`dairy-eggs`) — ألبان وبيض
2. **Fresh Fruits & Vegetables** (`fresh-fruits-vegetables`) — فواكه وخضروات طازجة
3. **Bakery & Bread** (`bakery-bread`) — مخبوزات وخبز
4. **Cold Beverages & Water** (`cold-beverages-water`) — مشروبات باردة ومياه
5. **Tea, Coffee & Hot Beverages** (`tea-coffee-hot-beverages`) — شاي وقهوة ومشروبات ساخنة
6. **Rice, Pasta & Grains** (`rice-pasta-grains`) — أرز ومكرونة وحبوب
7. **Cooking Oils, Ghee & Spices** (`cooking-oils-ghee-spices`) — زيوت طبخ وسمن وتوابل
8. **Meat, Poultry & Seafood** (`meat-poultry-seafood`) — لحوم ودواجن وأسماك
9. **Deli & Cold Cuts** (`deli-cold-cuts`) — لحوم باردة وأجبان ديلي
10. **Frozen Foods & Ice Cream** (`frozen-foods-ice-cream`) — مجمدات وآيس كريم
11. **Snacks & Chips** (`snacks-chips`) — سناكس وشيبسي
12. **Chocolates, Biscuits & Confectionery** (`chocolates-biscuits-confectionery`) — شوكولاتة وبسكويت وحلويات
13. **Breakfast & Spreads** (`breakfast-spreads`) — إفطار ومربى وسبريد
14. **Canned & Jarred Foods** (`canned-jarred-foods`) — معلبات وبرطمانات
15. **Sauces, Condiments & Baking** (`sauces-condiments-baking`) — صوصات وتوابل ومستلزمات خبز
16. **Ready-to-Eat & Prepared Foods** (`ready-to-eat-prepared-foods`) — وجبات جاهزة ومأكولات سريعة
17. **Household Cleaning & Laundry** (`household-cleaning-laundry`) — منظفات المنزل والغسيل
18. **Paper Goods & Disposables** (`paper-goods-disposables`) — مناديل ومنتجات ورقية
19. **Personal Care & Hygiene** (`personal-care-hygiene`) — عناية شخصية ونظافة
20. **Baby Care & Nutrition** (`baby-care-nutrition`) — عناية وتغذية الأطفال

</details>

<details>
<summary><strong>2. 30-Minute Caching & Live Discount Expiration (Supabase Realtime)</strong></summary>

- **Client 2-Tier Cache (`src/lib/cache/local-cache.ts`)**:
  - Namespace `elamal_cache_v2:` with `DEFAULT_CATALOG_TTL_MS = 30 * 60 * 1000` (30 minutes).
  - L1 in-memory `Map` + L2 `localStorage` with SSR safety, corrupted-JSON recovery, LRU eviction on `QuotaExceededError`, and automatic purge of user-scoped entries on `SIGNED_OUT` / `SIGNED_IN` / user mismatch.
- **Server Tagged Cache (`src/lib/catalog/queries.server.ts`)**:
  - Uses Next.js `unstable_cache` with `revalidate: 1800` (30 minutes) and tags `["catalog", "categories", "products", "offers", "banners"]`.
  - On-demand invalidation via `POST /api/cache/revalidate`.
- **Live Realtime Expiration (`src/providers/LiveDiscountsProvider.tsx`)**:
  - Subscribes to `postgres_changes` on `public.offers` (`*`) and `public.products` (`UPDATE`).
  - Schedules a precision `setTimeout` for the exact millisecond the earliest active offer's `ends_at` passes (plus a 15-second heartbeat).
  - Automatically removes expired offers/discounts live across **Home**, **Products**, **Offers**, **Favorites**, **Product Detail**, and **Cart**, while busting client + server caches.

</details>

<details>
<summary><strong>3. Authentication, 3-Zone Google Maps Validation & Account Deletion</strong></summary>

```mermaid
sequenceDiagram
  actor User
  participant App as Next.js App
  participant Auth as Supabase Auth
  participant RPC as PostgreSQL RPC
  participant Edge as Edge Function (delete-account)

  User->>App: Sign Up (Email + Phone) or Google OAuth
  App->>Auth: signUp() / signInWithOAuth()
  App->>User: Route to /auth/complete-profile
  Note over User,App: Phone pre-filled from sign-up (never asked twice)<br/>Address + Google Maps pin validated for Cairo, Alexandria & Beni Suef only
  User->>App: Submit Complete Profile
  App->>RPC: sign_in_customer(...)
  RPC-->>App: Profile saved + auto-prefilled at Checkout

  User->>App: Profile → Danger Zone → Delete Account
  App->>Edge: POST /functions/v1/delete-account (User JWT)
  Edge->>Edge: Verify JWT → detach orders (user_id = NULL)
  Edge->>Auth: admin.deleteUser(user.id)
  Edge-->>App: { ok: true } (Orders preserved, account deleted)
```

- **3-Tier GPS Detection**: High-accuracy GPS → relaxed Wi-Fi/network fallback → HTTPS IP fallback (`ipwho.is`), plus direct Google Maps link/coordinates paste and city presets.
- **Shipping Zones Enforced Client & Server (PostgreSQL)**: Only **Cairo**, **Alexandria**, and **Beni Suef** are accepted; coordinates outside these 3 governorates display a clear bilingual warning and block submission.

</details>

<details>
<summary><strong>4. Security Architecture</strong></summary>

- **3-Layer Strict Purchase Gating**: Guests can browse and fill a local cart, but Checkout, Orders, Profile, Favorites, and Reviews are guarded at the **UI layer**, **Next.js `src/proxy.ts` + Server Actions**, and **PostgreSQL RLS + `create_order` RPC**.
- **Server-Authoritative Checkout**: `public.create_order` locks inventory rows (`FOR UPDATE`), verifies `is_available` & stock, recalculates discounts and delivery fees (`35 EGP`, free at `>= 500 EGP`) in PostgreSQL—rejecting any client-tampered prices.
- **Zero Sensitive Card Storage**: Full card numbers and CVVs are validated in memory only and cleared immediately after submit; only `card_last4` / `card_brand` or `payment_wallet_last4` are recorded.
- **Safe Search & Auth Hygiene**: PostgREST `.or()` search inputs strip filter metacharacters; `delete-account` verifies caller JWT before invoking `service_role` admin deletion; `public.orders` preserves historical receipts via `ON DELETE SET NULL`.

</details>

---

## 🗄️ Supabase Database & Realtime

| Table | Key Columns & Guarantees | Realtime |
| :--- | :--- | :---: |
| `public.users` | `id` (FK → `auth.users ON DELETE CASCADE`), `full_name`, `email`, `phone NOT NULL UNIQUE`, `delivery_governorate`, `delivery_city`, `delivery_address_text`, `delivery_notes`, `location_lat`, `location_lng` | — |
| `public.categories` | 20 Egyptian supermarket categories with cascade-safe trigger-maintained `products_count` | — |
| `public.products` | Bilingual names/descriptions, `price_egp`, `sale_price_egp`, `unit_label`, `stock_quantity`, `is_available`, **`is_visible`** (default `true`), `rating_avg`, `reviews_count` | ✅ |
| `public.offers` | Scheduled promotions (`starts_at`, `ends_at`, `discount_percent` / `discount_amount`, `is_active`, optional `product_id` / `category_id`) | ✅ |
| `public.banners` | Picture-only Home carousel (`image_url`, `alt_en`, `alt_ar`, optional `redirect_url`, `display_order`, `is_active`, optional `starts_at` / `ends_at`) | ✅ |
| `public.favorites` | Single unified product favorites (`UNIQUE (user_id, product_id)`, `ON DELETE CASCADE`) | — |
| `public.product_reviews` | Verified 1–5 star reviews (`UNIQUE (product_id, user_id)`, `ON DELETE CASCADE`) | — |
| `public.orders` & `order_items` | Server-authoritative orders (`user_id` nullable with **`ON DELETE SET NULL`** to preserve order history if a user deletes their account) | — |

**Edge Functions & RPCs**:
- `supabase/functions/delete-account/index.ts` — Admin account deletion preserving orders
- `public.login_customer()` — Fetches authenticated customer profile
- `public.sign_in_customer(...)` — Upserts profile with Egyptian phone + Cairo/Alexandria/Beni Suef coordinate validation
- `public.create_order(...)` — Atomic stock locking & EGP pricing calculation
- `public.attach_payment_reference(...)` — Gateway transaction reference hook

---

## 🗺️ Routes & API Endpoints

| Route | Access | Description |
| :--- | :--- | :--- |
| `/` | Public | Picture-only whole-card sliding banners, hero, 20 categories (`4×5` grid), active offers, popular products |
| `/category/[slug]` | Public | Paginated Products catalog (**20 items/page**), 300ms search, sort, Grid/List toggle (`/category/all` for all) |
| `/product/[slug]` | Public | Product detail, red corner discount ribbon, live stock/discount updates, Buy Now, customer reviews |
| `/offers` | Public | Live flash offers & discounted products (auto-removes expired discounts live) |
| `/about` | Public | Who We Are, 6 Benefits cards, and Contact Info (Phone, WhatsApp, Email, Working Hours) |
| `/favorites` | Public / Prompted | Unified saved products; guests see the Login Benefits dialog & inline prompt |
| `/cart` | Public | Cart with live EGP totals, free delivery progress (`500 EGP`), and full-screen confirm dialogs |
| `/checkout` | **Auth + Complete Profile** | Pre-filled saved address + Vodafone Cash / Orange Cash / e& Money / Card selector |
| `/orders` & `/orders/[id]` | **Auth + Complete Profile** | Order history & confirmation receipt |
| `/profile` | **Auth + Complete Profile** | Edit personal info, saved delivery address & Google Maps pin, and Danger Zone **Delete Account** |
| `/auth/*` | Public / Flow-Guarded | `login`, `signup`, `callback` (PKCE), `complete-profile`, `forgot-password`, `reset-password` |
| `/api/favicon` | Public (Static) | Serves `assets/logo.jpeg` as the site favicon & app icon |
| `/api/cache/revalidate` | Internal | On-demand Next.js cache tag invalidation (`catalog`, `categories`, `products`, `offers`, `banners`) |
| `/api/payments/*` | Auth / Webhook | Gateway-ready `/api/payments/initiate` & `/api/payments/webhook` Route Handlers |

---

## 📸 Cloudinary Real-Photo Catalog Seeder

The project includes a zero-extra-dependency seeder (`scripts/seed-egypt-catalog.mjs`) that fetches **real photographed Egyptian product packaging** (e.g., V7 cans, Juhayna cartons, El Doha rice, Chipsy, Persil, Cerelac) from **Open Food Facts**, **Open Beauty Facts**, and **Open Products Facts**, uploads them directly to your **Cloudinary** account with `f_auto,q_auto` CDN optimization, and upserts **25–120 products per category** into Supabase:

```bash
npm run seed:catalog
# Optional flags:
node scripts/seed-egypt-catalog.mjs --min=25 --max=120 --concurrency=6
```

---

## 📂 Project Structure

<details>
<summary><strong>Click to expand folder tree</strong></summary>

```text
supermarket_ecommerce/
├── assets/
│   └── logo.jpeg                        # Brand logo (Header, Footer, Auth & /api/favicon)
├── scripts/
│   └── seed-egypt-catalog.mjs           # Cloudinary + Supabase 20-category real-photo seeder
├── supabase/
│   └── functions/
│       └── delete-account/index.ts      # Admin Edge Function for account deletion
├── src/
│   ├── proxy.ts                         # Next.js 16 route protection (0ms public fast path)
│   ├── actions/orders.actions.ts        # Server Action for create_order & payment initiation
│   ├── app/
│   │   ├── layout.tsx                   # Fonts, metadata, favicon, Header & Footer
│   │   ├── template.tsx                 # Motion route transition wrapper
│   │   ├── loading.tsx                  # Instant shimmer skeleton during navigation
│   │   ├── globals.css                  # Tailwind v4 @theme tokens, View Transitions, RTL rules
│   │   ├── page.tsx                     # Home page (RSC)
│   │   ├── about/page.tsx               # About page
│   │   ├── category/[slug]/page.tsx     # Paginated Products page (20/page)
│   │   ├── product/[slug]/page.tsx      # Product Detail + Reviews
│   │   ├── offers/page.tsx              # Flash Offers & Discounted Products
│   │   ├── favorites/page.tsx           # Unified Favorites
│   │   ├── cart/page.tsx                # Shopping Cart
│   │   ├── checkout/page.tsx            # Authenticated Egyptian Checkout
│   │   ├── orders/                      # Order History & Receipt ([id])
│   │   ├── profile/page.tsx             # Profile, Address/Map Editor & Delete Account
│   │   ├── auth/                        # login, signup, callback, complete-profile, forgot/reset
│   │   └── api/                         # favicon, cache/revalidate, payments/initiate & webhook
│   ├── components/
│   │   ├── about/AboutClient.tsx
│   │   ├── auth/AuthCardShell.tsx
│   │   ├── catalog/                     # HomeView, HomeBannerCarousel, CategoryBrowser, ProductCard, OffersView, FavoritesView
│   │   ├── checkout/CheckoutClient.tsx
│   │   ├── layout/                      # Header.tsx, Footer.tsx
│   │   ├── location/GoogleMapsLocationPicker.tsx
│   │   ├── motion/MotionPrimitives.tsx  # TransitionLink, startSafeViewTransition, Motion helpers
│   │   ├── orders/                      # OrdersListClient.tsx, OrderDetailClient.tsx
│   │   ├── product/ProductDetailClient.tsx
│   │   └── ui/                          # ConfirmDialog.tsx (portaled), EmptyState.tsx
│   ├── lib/
│   │   ├── cache/local-cache.ts         # 30-min 2-tier cache
│   │   ├── catalog/                     # queries.server.ts, types.ts
│   │   ├── i18n/                        # dictionaries.ts (EN + Egyptian AR), formatters.ts
│   │   ├── location/shipping-zones.ts   # Cairo, Alexandria & Beni Suef bounds + Maps URL parser
│   │   ├── payments/                    # validators.ts, adapter interface & stub
│   │   └── supabase/                    # client.ts, server.ts, database.types.ts, env.ts
│   └── providers/
│       ├── AppProviders.tsx             # Locale, Theme, Auth, Cart, Favorites, Toasts, Auth Modal
│       └── LiveDiscountsProvider.tsx    # Supabase Realtime streams + live expiry timer
└── next.config.ts
```

</details>

---

## 🚀 Getting Started

### 1. Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
PAYMENT_PROVIDER=stub

# Only needed for one-time catalog seeding (`npm run seed:catalog`):
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

### 2. Install & Run Locally
```bash
npm install
npm run dev
```
Open **`http://localhost:3000`**.

### 3. Typecheck & Production Build
```bash
npm run typecheck
npm run build
npm run start
```

### 4. Connecting Live Egyptian Payment Gateways & Google OAuth
- **Google OAuth**: Enable Google in **Supabase Dashboard → Authentication → Providers → Google** and add `http://localhost:3000/auth/callback` (plus your production callback URL) to Redirect URLs.
- **Paymob / Fawry / Kashier**: Implement `PaymentGatewayAdapter` in `src/lib/payments/`, switch the factory in `src/lib/payments/index.ts` via `PAYMENT_PROVIDER`, and verify webhook HMAC signatures in `src/app/api/payments/webhook/route.ts`.

---

## 📞 Store Contact Info

- **Phone & WhatsApp**: `01000512414`
- **Email**: `alamalmarket@gmail.com`
- **Working Hours**: Daily • 9:00 AM – 9:00 PM (Cairo Time)
- **Delivery Coverage**: Cairo, Alexandria & Beni Suef
