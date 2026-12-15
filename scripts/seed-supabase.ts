// scripts/seed-supabase.ts
/**
 * One-time idempotent migration & seed script for My Happy Earth (Phase 1).
 *
 * Reads existing categories from src/data/productsCategoriesData.tsx,
 * curated B2C seed products/reviews/blogs from src/data/catalogSeed.ts,
 * and (when Firebase credentials are available) existing Firestore `products`
 * and `blogs` documents, then upserts them into Supabase PostgreSQL.
 *
 * Usage:
 *   npm run db:seed:dry   # Preview migration counts without writing to Supabase
 *   npm run db:seed       # Upsert into provisioned Supabase project
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { initializeApp, getApps, getApp } from "firebase/app";
import { collection, getDocs, getFirestore } from "firebase/firestore";
import { SEED_BLOG_POSTS, SEED_CATEGORIES, SEED_PRODUCTS, SEED_REVIEWS } from "../src/data/catalogSeed";

function loadDotEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf-8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function parseAudPriceCents(priceStr: unknown): number {
  const match = String(priceStr || "").match(/[\d.]+/);
  if (!match) return 1995;
  const num = parseFloat(match[0]);
  return Number.isFinite(num) ? Math.round(num * 100) : 1995;
}

async function fetchLegacyFirebaseData() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!apiKey || !projectId) {
    return { firebaseProducts: [], firebaseBlogs: [] };
  }

  try {
    const app = !getApps().length
      ? initializeApp({
          apiKey,
          authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
          projectId,
          storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
          messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
          appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        })
      : getApp();
    const db = getFirestore(app);

    const [prodSnap, blogSnap] = await Promise.all([
      getDocs(collection(db, "products")),
      getDocs(collection(db, "blogs")),
    ]);

    return {
      firebaseProducts: prodSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      firebaseBlogs: blogSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    };
  } catch (err) {
    console.warn("Firebase read skipped (offline or unavailable):", (err as Error).message);
    return { firebaseProducts: [], firebaseBlogs: [] };
  }
}

async function main() {
  loadDotEnvLocal();
  const isDryRun = process.argv.includes("--dry-run");
  const { firebaseProducts, firebaseBlogs } = await fetchLegacyFirebaseData();

  console.log("=== My Happy Earth Phase 1 Migration Preview ===");
  console.log(`Mode: ${isDryRun ? "DRY RUN (no DB writes)" : "LIVE SUPABASE UPSERT"}`);
  console.log(`Seed categories: ${SEED_CATEGORIES.length}`);
  console.log(`Seed B2C products: ${SEED_PRODUCTS.length}`);
  console.log(`Seed Aussie reviews: ${SEED_REVIEWS.length}`);
  console.log(`Seed blog posts: ${SEED_BLOG_POSTS.length}`);
  console.log(`Legacy Firebase products found: ${firebaseProducts.length}`);
  console.log(`Legacy Firebase blogs found: ${firebaseBlogs.length}`);

  if (isDryRun) {
    console.log("Dry run complete. Exiting without modifying Supabase.");
    return;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "Missing SUPABASE_URL or SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY. Provision Supabase and set .env.local first, or run `npm run db:seed:dry`."
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Upsert categories
  const categoryRows = SEED_CATEGORIES.map((c) => ({
    slug: c.slug,
    name: c.name,
    subtitle: c.subtitle ?? null,
    industry: c.industry ?? null,
    description: c.description ?? null,
    contents: c.contents ?? null,
    channel: c.channel,
    hero_image_url: c.heroImageUrl,
    sort_order: c.sortOrder,
  }));

  const { data: upsertedCategories, error: catErr } = await supabase
    .from("categories")
    .upsert(categoryRows, { onConflict: "slug" })
    .select("id, slug");

  if (catErr) throw catErr;
  const categoryIdBySlug = new Map(
    (upsertedCategories || []).map((c) => [c.slug as string, c.id as string])
  );

  // 2. Upsert seed B2C products & variants
  const productIdBySlug = new Map<string, string>();
  for (const prod of SEED_PRODUCTS) {
    const primaryCatId = prod.categorySlugs[0]
      ? categoryIdBySlug.get(prod.categorySlugs[0]) ?? null
      : null;

    const { data: upsertedProd, error: prodErr } = await supabase
      .from("products")
      .upsert(
        {
          slug: prod.slug,
          category_id: primaryCatId,
          category_slugs: prod.categorySlugs,
          name: prod.name,
          subtitle: prod.subtitle ?? null,
          description_md: prod.descriptionMd,
          channel: prod.channel,
          base_price_aud_cents: prod.basePriceAudCents,
          compare_at_price_cents: prod.compareAtPriceCents ?? null,
          sub_discount_pct: prod.subDiscountPct,
          is_subscribable: prod.isSubscribable,
          is_bestseller: prod.isBestseller,
          badge: prod.badge ?? null,
          lifestyle_image_url: prod.lifestyleImageUrl ?? null,
          image_urls: prod.imageUrls,
          materials: prod.materials,
          sizes: prod.sizes,
          room_tags: prod.roomTags,
          plastic_items_replaced_est: prod.plasticItemsReplacedEst,
          eco_certifications: prod.ecoCertifications,
          material_breakdown: prod.materialBreakdown,
          avg_rating: prod.avgRating,
          review_count: prod.reviewCount,
          is_active: prod.isActive,
        },
        { onConflict: "slug" }
      )
      .select("id, slug")
      .single();

    if (prodErr) throw prodErr;
    productIdBySlug.set(prod.id, upsertedProd.id as string);

    const variantRows = prod.variants.map((v) => ({
      product_id: upsertedProd.id,
      sku: v.sku,
      title: v.title,
      price_aud_cents: v.priceAudCents,
      weight_grams: v.weightGrams,
      stock_sydney: v.stockSydney,
      stock_brisbane: v.stockBrisbane,
      low_stock_threshold: v.lowStockThreshold,
      image_url: v.imageUrl,
      is_default: v.isDefault,
    }));

    const { error: varErr } = await supabase
      .from("product_variants")
      .upsert(variantRows, { onConflict: "sku" });
    if (varErr) throw varErr;
  }

  // 3. Migrate legacy Firebase products (if present)
  for (const raw of firebaseProducts as Array<Record<string, unknown>>) {
    const name = String(raw.name || "Sustainable Essential");
    const slug = `${slugify(name)}-${String(raw.id).slice(0, 6)}`;
    const priceCents = parseAudPriceCents(raw.price);
    const cats = Array.isArray(raw.categories)
      ? (raw.categories as string[])
      : raw.category
        ? [String(raw.category)]
        : ["kind-kitchen"];
    const catSlugs = cats.map(slugify);
    const mats = Array.isArray(raw.materials)
      ? (raw.materials as string[])
      : raw.material
        ? [String(raw.material)]
        : [];
    const imgs = Array.isArray(raw.imageUrls)
      ? (raw.imageUrls as string[])
      : raw.imageUrl
        ? [String(raw.imageUrl)]
        : [];

    const { data: migratedProd, error: migErr } = await supabase
      .from("products")
      .upsert(
        {
          slug,
          legacy_firebase_id: String(raw.id),
          category_id: categoryIdBySlug.get(catSlugs[0]) ?? null,
          category_slugs: catSlugs,
          name,
          description_md: String(raw.description || ""),
          channel: "personal",
          base_price_aud_cents: priceCents,
          badge: raw.badge ? String(raw.badge) : null,
          image_urls: imgs,
          lifestyle_image_url: imgs[1] || imgs[0] || null,
          materials: mats,
          sizes: Array.isArray(raw.sizes) ? (raw.sizes as string[]) : [],
          avg_rating: Number(raw.rating || 4.8),
          is_active: true,
        },
        { onConflict: "legacy_firebase_id" }
      )
      .select("id")
      .single();

    if (migErr) throw migErr;

    const stockTotal = typeof raw.stock === "number" ? raw.stock : 40;
    const { error: migVarErr } = await supabase.from("product_variants").upsert(
      {
        product_id: migratedProd.id,
        sku: `FB-${String(raw.id).slice(0, 10).toUpperCase()}`,
        title: "Standard",
        price_aud_cents: priceCents,
        weight_grams: 250,
        stock_sydney: Math.ceil(stockTotal / 2),
        stock_brisbane: Math.floor(stockTotal / 2),
        image_url: imgs[0] ?? null,
        is_default: true,
      },
      { onConflict: "sku" }
    );
    if (migVarErr) throw migVarErr;
  }

  // 4. Seed approved Australian reviews
  for (const rev of SEED_REVIEWS) {
    const dbProdId = productIdBySlug.get(rev.productId);
    if (!dbProdId) continue;

    const { data: existing } = await supabase
      .from("reviews")
      .select("id")
      .eq("product_id", dbProdId)
      .eq("author_name", rev.authorName)
      .eq("suburb_state", rev.suburbState)
      .maybeSingle();

    if (!existing) {
      const { error: revErr } = await supabase.from("reviews").insert({
        product_id: dbProdId,
        author_name: rev.authorName,
        suburb_state: rev.suburbState,
        rating: rev.rating,
        body: rev.body,
        photo_urls: rev.photoUrls,
        is_verified_buyer: rev.isVerifiedBuyer,
        is_approved: rev.isApproved,
      });
      if (revErr) throw revErr;
    }
  }

  // 5. Upsert blog posts (seed + legacy Firebase blogs)
  const combinedBlogs = [
    ...SEED_BLOG_POSTS.map((b) => ({
      slug: b.slug,
      category: b.category,
      title: b.title,
      hero_image: b.heroImage,
      author_name: b.authorName,
      author_image: b.authorImage,
      linkedin_link: b.linkedinLink ?? null,
      published_date: b.date,
      read_time: b.readTime,
      sections: b.sections,
      is_published: true,
    })),
    ...(firebaseBlogs as Array<Record<string, unknown>>).map((b) => ({
      slug: String(b.slug || slugify(String(b.title || b.id))),
      legacy_firebase_id: String(b.id),
      category: String(b.category || "Circular Living"),
      title: String(b.title || "Journal Article"),
      hero_image: b.heroImage ? String(b.heroImage) : null,
      author_name: String(b.authorName || "My Happy Earth"),
      author_image: b.authorImage ? String(b.authorImage) : null,
      linkedin_link: b.linkedinLink ? String(b.linkedinLink) : null,
      published_date: String(b.date || new Date().toISOString().slice(0, 10)),
      read_time: String(b.readTime || "4 min read"),
      sections: Array.isArray(b.sections) ? b.sections : [],
      is_published: true,
    })),
  ];

  const { error: blogErr } = await supabase
    .from("blog_posts")
    .upsert(combinedBlogs, { onConflict: "slug" });
  if (blogErr) throw blogErr;

  console.log("Migration and seed completed successfully.");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
