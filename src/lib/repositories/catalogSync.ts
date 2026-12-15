// src/lib/repositories/catalogSync.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  SEED_BLOG_POSTS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from "@/data/catalogSeed";
import { getBlogPosts as getFirebaseBlogPosts } from "@/data/blogData";
import { getProducts as getFirebaseProducts } from "@/data/shopData";
import { isFirebaseConfigured } from "@/lib/env";
import {
  inferChannel,
  inferEcoCertifications,
  inferRoomTags,
  parsePriceToCents,
  sanitizeProductImageUrl,
  slugify,
} from "@/lib/repositories/catalogUtils";

export interface CatalogSyncSummary {
  categoriesUpserted: number;
  seedProductsUpserted: number;
  variantsUpserted: number;
  firebaseProductsMigrated: number;
  reviewsInserted: number;
  blogsUpserted: number;
}

function toIsoDateOnly(input: unknown): string {
  const fallback = new Date().toISOString().slice(0, 10);
  if (typeof input !== "string" || !input.trim()) return fallback;
  const trimmed = input.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toISOString().slice(0, 10);
}

/**
 * Idempotently syncs SEED_CATEGORIES, SEED_PRODUCTS (+ variants), optional
 * Firebase legacy products/blogs, SEED_REVIEWS, and SEED_BLOG_POSTS into Supabase.
 */
export async function syncCatalogToSupabase(
  supabase: SupabaseClient,
  options?: { includeFirebase?: boolean }
): Promise<CatalogSyncSummary> {
  const includeFirebase = options?.includeFirebase ?? true;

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

  // 2. Upsert seed B2C/B2B products & variants
  const productIdBySeedId = new Map<string, string>();
  let variantsUpserted = 0;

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
    productIdBySeedId.set(prod.id, upsertedProd.id as string);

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
    variantsUpserted += variantRows.length;
  }

  // 3. Migrate legacy Firebase products & blogs (if configured)
  let firebaseProductsMigrated = 0;
  let firebaseBlogs: Array<Record<string, unknown>> = [];

  if (includeFirebase && isFirebaseConfigured()) {
    try {
      const [fbProducts, fbBlogs] = await Promise.race([
        Promise.all([getFirebaseProducts(), getFirebaseBlogPosts()]),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Firebase read timeout")), 5000)
        ),
      ]);
      firebaseBlogs = fbBlogs as unknown as Array<Record<string, unknown>>;

      for (const raw of fbProducts) {
        const fbId = raw.id || slugify(raw.name);
        const slug = `${slugify(raw.name)}-${String(fbId).slice(0, 6)}`;
        const priceCents = parsePriceToCents(raw.price);
        const cats = raw.categories?.length
          ? raw.categories
          : raw.category
            ? [raw.category]
            : ["Kind Kitchen"];
        const catSlugs = cats.map(slugify);
        const mats = raw.materials?.length
          ? raw.materials
          : raw.material
            ? [raw.material]
            : ["Bamboo"];
        const rawImgs = raw.imageUrls?.length
          ? raw.imageUrls
          : raw.imageUrl
            ? [raw.imageUrl]
            : [];
        const imgs = rawImgs.map(sanitizeProductImageUrl);
        const channel = inferChannel(cats);

        const { data: migratedProd, error: migErr } = await supabase
          .from("products")
          .upsert(
            {
              slug,
              legacy_firebase_id: String(fbId),
              category_id: categoryIdBySlug.get(catSlugs[0]) ?? null,
              category_slugs: catSlugs,
              name: raw.name,
              description_md: raw.description || "",
              channel,
              base_price_aud_cents: priceCents,
              badge: raw.badge || null,
              image_urls: imgs,
              lifestyle_image_url: imgs[1] || imgs[0] || null,
              materials: mats,
              sizes: raw.sizes || [],
              room_tags: inferRoomTags(raw.name, cats, mats),
              eco_certifications: inferEcoCertifications(mats, raw.name),
              avg_rating: Math.min(5, Math.max(0, Number(raw.rating) || 4.8)),
              is_active: true,
            },
            { onConflict: "legacy_firebase_id" }
          )
          .select("id")
          .single();

        if (migErr) throw migErr;

        const stockTotal =
          typeof raw.stock === "number" && Number.isFinite(raw.stock)
            ? Math.max(0, Math.round(raw.stock))
            : 40;
        const { error: migVarErr } = await supabase
          .from("product_variants")
          .upsert(
            {
              product_id: migratedProd.id,
              sku: `FB-${String(fbId).slice(0, 10).toUpperCase()}`,
              title: raw.sizes?.[0] || "Standard",
              price_aud_cents: priceCents,
              weight_grams: 250,
              stock_sydney: Math.ceil(stockTotal / 2),
              stock_brisbane: Math.floor(stockTotal / 2),
              image_url: imgs[0] ?? "/products/organic-living.jpg",
              is_default: true,
            },
            { onConflict: "sku" }
          );
        if (migVarErr) throw migVarErr;

        firebaseProductsMigrated += 1;
        variantsUpserted += 1;
      }
    } catch (err) {
      console.warn("Firebase catalog read skipped during Supabase sync:", err);
    }
  }

  // 4. Seed approved Australian reviews
  let reviewsInserted = 0;
  for (const rev of SEED_REVIEWS) {
    const dbProdId = productIdBySeedId.get(rev.productId);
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
      reviewsInserted += 1;
    }
  }

  // 5. Upsert blog posts (seed + legacy Firebase blogs), deduplicated by slug
  const rawCombinedBlogs = [
    ...SEED_BLOG_POSTS.map((b) => ({
      slug: b.slug,
      legacy_firebase_id: null as string | null,
      category: b.category,
      title: b.title,
      hero_image: b.heroImage,
      author_name: b.authorName,
      author_image: b.authorImage,
      linkedin_link: b.linkedinLink ?? null,
      published_date: toIsoDateOnly(b.date),
      read_time: b.readTime,
      sections: b.sections,
      is_published: true,
    })),
    ...firebaseBlogs.map((b, idx) => ({
      slug:
        String(b.slug || slugify(String(b.title || `post-${idx}`))) ||
        `post-${idx}`,
      legacy_firebase_id: b.id ? String(b.id) : null,
      category: String(b.category || "Circular Living"),
      title: String(b.title || "Journal Article"),
      hero_image: b.heroImage ? String(b.heroImage) : null,
      author_name: String(b.authorName || "My Happy Earth"),
      author_image: b.authorImage ? String(b.authorImage) : null,
      linkedin_link: b.linkedinLink ? String(b.linkedinLink) : null,
      published_date: toIsoDateOnly(b.date),
      read_time: String(b.readTime || "4 min read"),
      sections: Array.isArray(b.sections) ? b.sections : [],
      is_published: true,
    })),
  ];

  const uniqueBlogsBySlug = new Map<string, (typeof rawCombinedBlogs)[number]>();
  for (const post of rawCombinedBlogs) {
    if (!uniqueBlogsBySlug.has(post.slug)) {
      uniqueBlogsBySlug.set(post.slug, post);
    }
  }
  const combinedBlogs = Array.from(uniqueBlogsBySlug.values());

  const { error: blogErr } = await supabase
    .from("blog_posts")
    .upsert(combinedBlogs, { onConflict: "slug" });
  if (blogErr) throw blogErr;

  return {
    categoriesUpserted: categoryRows.length,
    seedProductsUpserted: SEED_PRODUCTS.length,
    variantsUpserted,
    firebaseProductsMigrated,
    reviewsInserted,
    blogsUpserted: combinedBlogs.length,
  };
}
