#!/usr/bin/env node
/**
 * El Amal Market — Real-Photo Egyptian Supermarket Catalog Seeder (Cloudinary + Supabase)
 *
 * 1. Fetches real photographed Egyptian supermarket products (original packaging images,
 *    e.g., V7 cans, Juhayna cartons, El Doha bags, Chipsy, Persil, Pampers) from:
 *      - Open Food Facts (eg.openfoodfacts.org / world.openfoodfacts.org)
 *      - Open Beauty Facts (world.openbeautyfacts.org)
 *      - Open Products Facts (world.openproductsfacts.org)
 * 2. Uploads every product & category photo directly to YOUR Cloudinary account
 *    under `el-amal-market/categories/...` and `el-amal-market/products/<category>/...`
 *    with automatic `f_auto,q_auto` CDN optimization (zero extra npm packages needed).
 * 3. Upserts all 20 category cover URLs, existing products, and 25–120 unique products
 *    per category into Supabase (`public.products`) pointing strictly to `res.cloudinary.com`.
 *
 * Required in `.env.local`:
 *   NEXT_PUBLIC_SUPABASE_URL=...
 *   SUPABASE_SERVICE_ROLE_KEY=...
 *   CLOUDINARY_CLOUD_NAME=...
 *   CLOUDINARY_API_KEY=...
 *   CLOUDINARY_API_SECRET=...
 *
 * Usage:
 *   npm run seed:catalog
 *
 * Optional flags:
 *   --min=25         Minimum items per category (default 25)
 *   --max=120        Maximum items per category (default 120)
 *   --concurrency=6  Parallel Cloudinary uploads (default 6)
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const args = process.argv.slice(2);
const minArg = Number(args.find((a) => a.startsWith("--min="))?.split("=")[1] || 25);
const maxArg = Number(args.find((a) => a.startsWith("--max="))?.split("=")[1] || 120);
const concurrency = Math.max(
  1,
  Math.min(10, Number(args.find((a) => a.startsWith("--concurrency="))?.split("=")[1] || 6))
);

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;

const missing = [];
if (!SUPABASE_URL) missing.push("NEXT_PUBLIC_SUPABASE_URL");
if (!SERVICE_ROLE_KEY) missing.push("SUPABASE_SERVICE_ROLE_KEY");
if (!CLOUDINARY_CLOUD_NAME) missing.push("CLOUDINARY_CLOUD_NAME");
if (!CLOUDINARY_API_KEY) missing.push("CLOUDINARY_API_KEY");
if (!CLOUDINARY_API_SECRET) missing.push("CLOUDINARY_API_SECRET");

if (missing.length > 0) {
  console.error(
    `\n[Error] Missing required env vars in .env.local:\n  - ${missing.join("\n  - ")}\n` +
      "\nAdd your Cloudinary credentials (Dashboard > Programmable Media > API Keys) and\n" +
      "Supabase service_role key to .env.local, then re-run `npm run seed:catalog`.\n"
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const USER_AGENT = "ElAmalMarketSeeder/3.0 (alamalmarket@gmail.com)";

const CATEGORY_CONFIGS = [
  {
    slug: "dairy-eggs",
    nameEn: "Dairy & Eggs",
    nameAr: "ألبان وبيض",
    targetCount: 55,
    priceRange: [18, 220],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["juhayna", "domty", "obour land", "almarai", "lamar milk", "president cheese", "kiri", "danone"],
    fallbackTags: ["dairies", "milks", "cheeses", "yogurts", "eggs"],
  },
  {
    slug: "fresh-fruits-vegetables",
    nameEn: "Fresh Fruits & Vegetables",
    nameAr: "فواكه وخضروات طازجة",
    targetCount: 40,
    priceRange: [15, 140],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["fresh tomatoes", "potatoes", "onions", "apples", "oranges", "bananas", "dates", "salad"],
    fallbackTags: ["fresh-vegetables", "fresh-fruits", "fruits-and-vegetables"],
  },
  {
    slug: "bakery-bread",
    nameEn: "Bakery & Bread",
    nameAr: "مخبوزات وخبز",
    targetCount: 45,
    priceRange: [12, 130],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["molto", "rich bake", "croissant", "toast bread", "pita bread", "tortilla", "rusks", "cake"],
    fallbackTags: ["breads", "croissants", "pastries", "buns"],
  },
  {
    slug: "cold-beverages-water",
    nameEn: "Cold Beverages & Water",
    nameAr: "مشروبات باردة ومياه",
    targetCount: 85,
    priceRange: [10, 120],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["v7 cola", "v7", "spiro spathis", "schweppes", "juhayna juice", "beyti juice", "nestle pure life", "dasani", "baraka water", "fayrouz", "birell", "pepsi", "7up"],
    fallbackTags: ["sodas", "carbonated-drinks", "fruit-juices", "mineral-waters", "iced-teas"],
  },
  {
    slug: "tea-coffee-hot-beverages",
    nameEn: "Tea, Coffee & Hot Beverages",
    nameAr: "شاي وقهوة ومشروبات ساخنة",
    targetCount: 55,
    priceRange: [25, 340],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["el arosa tea", "lipton", "ahmad tea", "abu auf", "nescafe", "bonjorno", "cappuccino", "hot chocolate", "green tea", "sahlab"],
    fallbackTags: ["teas", "coffees", "instant-coffees", "cocoa-and-its-products"],
  },
  {
    slug: "rice-pasta-grains",
    nameEn: "Rice, Pasta & Grains",
    nameAr: "أرز ومكرونة وحبوب",
    targetCount: 60,
    priceRange: [22, 180],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["el doha", "regina pasta", "el maleka", "italiano pasta", "egyptian rice", "basmati rice", "lentils", "oats", "quinoa", "flour"],
    fallbackTags: ["pastas", "rices", "lentils", "oats", "grains"],
  },
  {
    slug: "cooking-oils-ghee-spices",
    nameEn: "Cooking Oils, Ghee & Spices",
    nameAr: "زيوت طبخ وسمن وتوابل",
    targetCount: 50,
    priceRange: [20, 420],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["crystal oil", "afia oil", "wadi food olive oil", "rawabi ghee", "fern ghee", "shirat", "bab el sham spices", "black pepper", "cumin", "turmeric"],
    fallbackTags: ["vegetable-oils", "olive-oils", "sunflower-oils", "spices", "herbs-and-spices"],
  },
  {
    slug: "meat-poultry-seafood",
    nameEn: "Meat, Poultry & Seafood",
    nameAr: "لحوم ودواجن وأسماك",
    targetCount: 35,
    priceRange: [95, 520],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["chicken breast", "beef burger", "kofta", "shrimp", "salmon", "tilapia", "sausage", "escalope"],
    fallbackTags: ["poultries", "beef", "seafood", "fishes"],
  },
  {
    slug: "deli-cold-cuts",
    nameEn: "Deli & Cold Cuts",
    nameAr: "لحوم باردة وأجبان ديلي",
    targetCount: 35,
    priceRange: [45, 290],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["halwani", "atyab", "luncheon", "smoked turkey", "pastrami", "roast beef", "cheddar cheese", "gouda", "roumi cheese"],
    fallbackTags: ["cold-cuts", "sliced-cheeses", "cured-meats", "sausages"],
  },
  {
    slug: "frozen-foods-ice-cream",
    nameEn: "Frozen Foods & Ice Cream",
    nameAr: "مجمدات وآيس كريم",
    targetCount: 55,
    priceRange: [25, 280],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["americana", "farm frites", "basma frozen", "koki chicken", "frozen peas", "molokhia", "ice cream", "magnum", "cornetto", "friday ice cream"],
    fallbackTags: ["frozen-foods", "ice-creams", "frozen-vegetables", "frozen-pizzas"],
  },
  {
    slug: "snacks-chips",
    nameEn: "Snacks & Chips",
    nameAr: "سناكس وشيبسي",
    targetCount: 80,
    priceRange: [10, 95],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["chipsy", "tiger chips", "lays", "doritos", "cheetos", "bake rolz", "window snacks", "popcorn", "peanuts", "abu auf nuts", "pretzels"],
    fallbackTags: ["potato-crisps", "salty-snacks", "corn-chips", "nuts", "popcorn"],
  },
  {
    slug: "chocolates-biscuits-confectionery",
    nameEn: "Chocolates, Biscuits & Confectionery",
    nameAr: "شوكولاتة وبسكويت وحلويات",
    targetCount: 95,
    priceRange: [10, 195],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["bisco misr", "todo cake", "corona chocolate", "galaxy", "cadbury", "kitkat", "oreo", "ulker", "el shamadan", "hohos", "twinkies", "ferrero", "haribo", "mentos"],
    fallbackTags: ["chocolates", "biscuits", "cookies", "candies", "wafers"],
  },
  {
    slug: "breakfast-spreads",
    nameEn: "Breakfast & Spreads",
    nameAr: "إفطار ومربى وسبريد",
    targetCount: 45,
    priceRange: [35, 260],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["vitrac jam", "hero jam", "halawa", "el rashidi el mizan", "nutella", "peanut butter", "corn flakes", "honey", "isis honey", "tahini"],
    fallbackTags: ["jams", "honeys", "chocolate-spreads", "breakfast-cereals", "peanut-butters"],
  },
  {
    slug: "canned-jarred-foods",
    nameEn: "Canned & Jarred Foods",
    nameAr: "معلبات وبرطمانات",
    targetCount: 50,
    priceRange: [22, 185],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["harvest fava beans", "americana foul", "sunshine tuna", "dolfin tuna", "sardines", "sweet corn", "olives", "pickles", "mushrooms", "chickpeas"],
    fallbackTags: ["canned-foods", "canned-fishes", "canned-vegetables", "canned-legumes"],
  },
  {
    slug: "sauces-condiments-baking",
    nameEn: "Sauces, Condiments & Baking",
    nameAr: "صوصات وتوابل ومستلزمات خبز",
    targetCount: 60,
    priceRange: [18, 175],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["heinz ketchup", "heinz mayonnaise", "tomato paste", "mustard", "soy sauce", "barbecue sauce", "hot sauce", "baking powder", "vanilla", "yeast", "vinegar"],
    fallbackTags: ["sauces", "ketchup", "mayonnaises", "tomato-sauces", "baking-aids"],
  },
  {
    slug: "ready-to-eat-prepared-foods",
    nameEn: "Ready-to-Eat & Prepared Foods",
    nameAr: "وجبات جاهزة ومأكولات سريعة",
    targetCount: 40,
    priceRange: [15, 160],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["indomie", "instant noodles", "knorr soup", "maggi soup", "mac and cheese", "hummus", "baba ghanoush", "ready meal", "cup noodles"],
    fallbackTags: ["instant-noodles", "soups", "prepared-meals", "sandwiches"],
  },
  {
    slug: "household-cleaning-laundry",
    nameEn: "Household Cleaning & Laundry",
    nameAr: "منظفات المنزل والغسيل",
    targetCount: 45,
    priceRange: [30, 380],
    host: "https://world.openproductsfacts.org",
    egyptQueries: ["persil", "ariel", "tide", "pril", "fairy", "clorox", "downy", "vanish", "detergent", "dishwashing", "floor cleaner", "glass cleaner"],
    fallbackTags: ["laundry-detergents", "dishwashing-liquids", "household-cleaners", "fabric-softeners"],
  },
  {
    slug: "paper-goods-disposables",
    nameEn: "Paper Goods & Disposables",
    nameAr: "مناديل ومنتجات ورقية",
    targetCount: 30,
    priceRange: [20, 210],
    host: "https://world.openproductsfacts.org",
    egyptQueries: ["fine tissues", "zeina tissues", "papia", "familia", "kitchen towel", "toilet paper", "aluminum foil", "cling film", "garbage bags", "paper cups"],
    fallbackTags: ["paper-towels", "toilet-papers", "tissues", "disposables"],
  },
  {
    slug: "personal-care-hygiene",
    nameEn: "Personal Care & Hygiene",
    nameAr: "عناية شخصية ونظافة",
    targetCount: 60,
    priceRange: [25, 320],
    host: "https://world.openbeautyfacts.org",
    egyptQueries: ["dettol", "dove", "nivea", "lux", "lifebuoy", "signal toothpaste", "colgate", "pantene", "head and shoulders", "garnier", "rexona", "axe", "vaseline"],
    fallbackTags: ["shampoos", "soaps", "toothpastes", "deodorants", "shower-gels", "body-lotions"],
  },
  {
    slug: "baby-care-nutrition",
    nameEn: "Baby Care & Nutrition",
    nameAr: "عناية وتغذية الأطفال",
    targetCount: 35,
    priceRange: [40, 480],
    host: "https://world.openfoodfacts.org",
    egyptQueries: ["cerelac", "hero baby", "gerber", "aptamil", "nan milk", "bebelac", "baby puree", "baby biscuits"],
    fallbackTags: ["baby-foods", "infant-formulas", "baby-snacks"],
  },
];

function slugify(input) {
  return String(input || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function hashNumber(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickPrice(seedStr, [minP, maxP]) {
  const h = hashNumber(seedStr);
  const raw = minP + (h % Math.max(1, maxP - minP + 1));
  const price = Math.round(raw * 2) / 2;
  const hasSale = h % 5 === 0;
  const discountPct = 10 + (h % 3) * 5;
  const salePrice = hasSale ? Math.max(5, Math.round(price * (1 - discountPct / 100))) : null;
  return { price, salePrice };
}

function isGoodImageUrl(url) {
  if (!url || typeof url !== "string") return false;
  if (!url.startsWith("https://")) return false;
  if (url.includes("invalid") || url.includes("placeholder")) return false;
  return (
    url.includes("images.openfoodfacts.org") ||
    url.includes("images.openbeautyfacts.org") ||
    url.includes("images.openproductsfacts.org")
  );
}

async function fetchJsonWithRetry(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch {
      if (attempt === retries) return null;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  return null;
}

/**
 * Signed upload to Cloudinary REST API (no SDK required).
 * Returns an optimized `https://res.cloudinary.com/.../upload/f_auto,q_auto/...` URL.
 */
async function uploadImageToCloudinary(sourceUrl, folder, publicId) {
  if (!sourceUrl) return null;
  if (sourceUrl.startsWith(`https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/`)) {
    return sourceUrl;
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const timestamp = String(Math.floor(Date.now() / 1000));
      const paramsToSign = {
        folder,
        overwrite: "true",
        public_id: publicId,
        timestamp,
      };
      const signString =
        Object.keys(paramsToSign)
          .sort()
          .map((k) => `${k}=${paramsToSign[k]}`)
          .join("&") + CLOUDINARY_API_SECRET;

      const signature = crypto.createHash("sha1").update(signString).digest("hex");

      const body = new URLSearchParams({
        file: sourceUrl,
        api_key: CLOUDINARY_API_KEY,
        timestamp,
        folder,
        public_id: publicId,
        overwrite: "true",
        signature,
      });

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(20000),
      });

      if (!res.ok) {
        if (attempt === 1) return null;
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }

      const json = await res.json();
      if (!json?.secure_url) return null;
      // Inject f_auto,q_auto for automatic WebP/AVIF & quality optimization
      return json.secure_url.replace("/upload/", "/upload/f_auto,q_auto/");
    } catch {
      if (attempt === 1) return null;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  return null;
}

async function runPool(items, limit, worker) {
  const results = [];
  let index = 0;
  async function next() {
    while (index < items.length) {
      const i = index++;
      results[i] = await worker(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => next()));
  return results;
}

async function searchOpenFacts(host, params) {
  const qs = new URLSearchParams({
    action: "process",
    json: "1",
    fields:
      "code,product_name,product_name_en,product_name_ar,brands,quantity,image_front_url,image_url,generic_name_en,generic_name_ar",
    ...params,
  });
  const data = await fetchJsonWithRetry(`${host}/cgi/search.pl?${qs.toString()}`);
  return Array.isArray(data?.products) ? data.products : [];
}

function normalizeProduct(raw, categoryConfig, seenSlugs, seenImages) {
  const sourceImageUrl = isGoodImageUrl(raw.image_front_url)
    ? raw.image_front_url
    : isGoodImageUrl(raw.image_url)
      ? raw.image_url
      : null;
  if (!sourceImageUrl || seenImages.has(sourceImageUrl)) return null;

  const rawEn = (raw.product_name_en || raw.product_name || "").trim();
  const rawAr = (raw.product_name_ar || "").trim();
  if (!rawEn && !rawAr) return null;

  const brand = (raw.brands || "").split(",")[0].trim() || "El Amal Selection";
  const nameEn = (rawEn || `${brand} ${rawAr}`).slice(0, 110);
  const nameAr = (rawAr || `${nameEn}`).slice(0, 110);

  const unitLabel = (raw.quantity || "").trim().slice(0, 28) || "1 Pack";
  const codeSuffix = String(raw.code || "").replace(/\D/g, "").slice(-6);
  const baseSlug = slugify(`${brand}-${nameEn}`) || slugify(categoryConfig.slug);
  const slug = codeSuffix ? `${baseSlug}-${codeSuffix}` : `${baseSlug}-${hashNumber(sourceImageUrl) % 99999}`;

  if (!slug || seenSlugs.has(slug)) return null;

  const { price, salePrice } = pickPrice(slug, categoryConfig.priceRange);
  const h = hashNumber(slug);
  const stockQuantity = 12 + (h % 88);
  const ratingAvg = Number((4.1 + (h % 9) * 0.1).toFixed(1));

  const descEn =
    (raw.generic_name_en || "").trim().slice(0, 240) ||
    `Authentic ${brand} ${nameEn} (${unitLabel}) from the ${categoryConfig.nameEn} department at El Amal Market.`;
  const descAr =
    (raw.generic_name_ar || "").trim().slice(0, 240) ||
    `${nameAr} أصلي من ${brand} (${unitLabel}) متوفر الآن في قسم ${categoryConfig.nameAr} لدى الأمل ماركت.`;

  seenSlugs.add(slug);
  seenImages.add(sourceImageUrl);

  return {
    category_slug: categoryConfig.slug,
    slug,
    brand: brand.slice(0, 60),
    name_en: nameEn,
    name_ar: nameAr,
    description_en: descEn,
    description_ar: descAr,
    price_egp: price,
    sale_price_egp: salePrice,
    unit_label: unitLabel,
    stock_quantity: stockQuantity,
    is_available: true,
    source_image_url: sourceImageUrl,
    rating_avg: ratingAvg,
    reviews_count: 0,
  };
}

async function collectCategoryProducts(config, globalSeenSlugs, globalSeenImages) {
  const target = Math.max(minArg, Math.min(maxArg, config.targetCount));
  const collected = [];

  for (const term of config.egyptQueries) {
    if (collected.length >= target) break;
    const egRows = await searchOpenFacts(config.host, {
      search_terms: term,
      tagtype_0: "countries",
      tag_contains_0: "contains",
      tag_0: "egypt",
      page_size: "24",
    });
    for (const raw of egRows) {
      if (collected.length >= target) break;
      const item = normalizeProduct(raw, config, globalSeenSlugs, globalSeenImages);
      if (item) collected.push(item);
    }
  }

  for (const term of config.egyptQueries) {
    if (collected.length >= target) break;
    const globalRows = await searchOpenFacts(config.host, {
      search_terms: term,
      page_size: "24",
    });
    for (const raw of globalRows) {
      if (collected.length >= target) break;
      const item = normalizeProduct(raw, config, globalSeenSlugs, globalSeenImages);
      if (item) collected.push(item);
    }
  }

  for (const tag of config.fallbackTags) {
    if (collected.length >= target) break;
    const tagRows = await searchOpenFacts(config.host, {
      tagtype_0: "categories",
      tag_contains_0: "contains",
      tag_0: tag,
      page_size: "40",
    });
    for (const raw of tagRows) {
      if (collected.length >= target) break;
      const item = normalizeProduct(raw, config, globalSeenSlugs, globalSeenImages);
      if (item) collected.push(item);
    }
  }

  return collected;
}

async function migrateExistingCategoryImages(catRows) {
  console.log("1/3 Uploading category cover images to Cloudinary (`el-amal-market/categories/...`)...");
  await runPool(catRows, concurrency, async (cat) => {
    if (!cat.image_url) return;
    const cloudUrl = await uploadImageToCloudinary(
      cat.image_url,
      "el-amal-market/categories",
      cat.slug
    );
    if (cloudUrl && cloudUrl !== cat.image_url) {
      await supabase.from("categories").update({ image_url: cloudUrl }).eq("id", cat.id);
    }
  });
}

async function migrateExistingProductImages() {
  console.log("2/3 Uploading existing product images to Cloudinary (`el-amal-market/products/existing/...`)...");
  const { data: existingProducts } = await supabase
    .from("products")
    .select("id, slug, image_url");
  if (!existingProducts?.length) return;

  await runPool(existingProducts, concurrency, async (prod) => {
    if (!prod.image_url) return;
    const cloudUrl = await uploadImageToCloudinary(
      prod.image_url,
      "el-amal-market/products/existing",
      prod.slug
    );
    if (cloudUrl && cloudUrl !== prod.image_url) {
      await supabase.from("products").update({ image_url: cloudUrl }).eq("id", prod.id);
    }
  });
}

async function main() {
  console.log(`\nEl Amal Market — Cloudinary Real-Photo Seeder (${CATEGORY_CONFIGS.length} categories)`);
  console.log(`Cloud: ${CLOUDINARY_CLOUD_NAME} | Target/category: ${minArg}–${maxArg} | Concurrency: ${concurrency}\n`);

  const { data: catRows, error: catErr } = await supabase
    .from("categories")
    .select("id, slug, image_url");

  if (catErr || !catRows) {
    console.error("Failed to fetch categories from Supabase:", catErr?.message);
    process.exit(1);
  }

  const catIdBySlug = new Map(catRows.map((c) => [c.slug, c.id]));

  await migrateExistingCategoryImages(catRows);
  await migrateExistingProductImages();

  console.log("\n3/3 Fetching real packaging photos & uploading to Cloudinary...\n");

  const globalSeenSlugs = new Set();
  const globalSeenImages = new Set();
  let totalUpserted = 0;

  for (const config of CATEGORY_CONFIGS) {
    const categoryId = catIdBySlug.get(config.slug);
    if (!categoryId) continue;

    process.stdout.write(`[${config.slug}] searching... `);
    const candidates = await collectCategoryProducts(config, globalSeenSlugs, globalSeenImages);
    process.stdout.write(`uploading ${candidates.length} photos to Cloudinary... `);

    const uploadedRows = (
      await runPool(candidates, concurrency, async (item) => {
        const cloudUrl = await uploadImageToCloudinary(
          item.source_image_url,
          `el-amal-market/products/${config.slug}`,
          item.slug
        );
        if (!cloudUrl) return null;
        const { category_slug: _c, source_image_url: _s, ...rest } = item;
        return {
          ...rest,
          category_id: categoryId,
          image_url: cloudUrl,
        };
      })
    ).filter(Boolean);

    if (uploadedRows.length > 0) {
      const { error } = await supabase
        .from("products")
        .upsert(uploadedRows, { onConflict: "slug" });
      if (error) {
        console.log(`DB error: ${error.message}`);
      } else {
        totalUpserted += uploadedRows.length;
        console.log(`saved ${uploadedRows.length} products (hosted on Cloudinary)`);
      }
    } else {
      console.log("0 uploaded");
    }
  }

  console.log(`\nDone! ${totalUpserted} products + all category images are now hosted on Cloudinary (${CLOUDINARY_CLOUD_NAME}) and saved in Supabase.`);
}

main().catch((err) => {
  console.error("Seeder crashed:", err);
  process.exit(1);
});
