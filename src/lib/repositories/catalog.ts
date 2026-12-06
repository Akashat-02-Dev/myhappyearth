// src/lib/repositories/catalog.ts
import { getSupabaseServerReadClient } from "@/lib/supabase/server";
import { getProducts as getFirebaseProducts, type Product as LegacyProduct } from "@/data/shopData";
import { getBlogPosts as getFirebaseBlogPosts, type BlogPost as LegacyBlogPost } from "@/data/blogData";
import { isFirebaseConfigured } from "@/lib/env";
import {
  SEED_BLOG_POSTS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from "@/data/catalogSeed";
import type {
  BlogPostRecord,
  CategoryRecord,
  EcoCertification,
  ProductRecord,
  ProductVariantRecord,
  ReviewRecord,
} from "@/types/commerce";

interface DbCategoryRow {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  industry: string | null;
  description: string | null;
  contents: string | null;
  channel: "personal" | "commercial" | "both";
  hero_image_url: string | null;
  sort_order: number | null;
}

interface DbVariantRow {
  id: string;
  product_id: string;
  sku: string;
  title: string;
  price_aud_cents: number;
  weight_grams: number;
  stock_sydney: number;
  stock_brisbane: number;
  low_stock_threshold: number;
  image_url: string | null;
  is_default: boolean;
}

interface DbProductRow {
  id: string;
  slug: string;
  legacy_firebase_id: string | null;
  category_id: string | null;
  category_slugs: string[] | null;
  name: string;
  subtitle: string | null;
  description_md: string;
  channel: "personal" | "commercial" | "both";
  base_price_aud_cents: number;
  compare_at_price_cents: number | null;
  sub_discount_pct: number | null;
  is_subscribable: boolean;
  is_bestseller: boolean;
  badge: string | null;
  lifestyle_image_url: string | null;
  image_urls: string[] | null;
  materials: string[] | null;
  sizes: string[] | null;
  room_tags: string[] | null;
  plastic_items_replaced_est: number | null;
  eco_certifications: EcoCertification[] | null;
  material_breakdown: string | null;
  avg_rating: number | null;
  review_count: number | null;
  is_active: boolean;
  product_variants?: DbVariantRow[];
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function parsePriceToCents(priceStr: string | undefined): number {
  if (!priceStr) return 1995;
  const match = String(priceStr).match(/[\d.]+/);
  if (!match) return 1995;
  const parsed = parseFloat(match[0]);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 1995;
}

import { personalCategories, commercialCategories } from "@/data/productsCategoriesData";

const PERSONAL_CATEGORY_SET = new Set(personalCategories.map((c) => c.title.toLowerCase()));
const COMMERCIAL_CATEGORY_SET = new Set(commercialCategories.map((c) => c.title.toLowerCase()));

function inferChannel(categories: string[]): "personal" | "commercial" | "both" {
  let hasPersonal = false;
  let hasCommercial = false;
  for (const cat of categories) {
    const lower = cat.toLowerCase();
    if (PERSONAL_CATEGORY_SET.has(lower)) hasPersonal = true;
    if (COMMERCIAL_CATEGORY_SET.has(lower)) hasCommercial = true;
  }
  if (hasPersonal && hasCommercial) return "both";
  if (hasCommercial) return "commercial";
  return "personal";
}

function inferRoomTags(name: string, categories: string[], materials: string[]): string[] {
  const haystack = `${name} ${categories.join(" ")} ${materials.join(" ")}`.toLowerCase();
  const rooms: string[] = [];
  if (/(tooth|brush|comb|soap|personal|bathroom|daily rituals|welcome suite|comfort|healing)/.test(haystack)) {
    rooms.push("Bathroom");
  }
  if (/(bag|tote|bottle|sip|carry|cutlery|travel|straw|tumbler|cup|stay|gather)/.test(haystack)) {
    rooms.push("On-the-Go");
  }
  if (/(kitchen|plate|bowl|dining|sponge|loofah|wrap|liner|table|tray|spoon|fork|knife)/.test(haystack) || rooms.length === 0) {
    rooms.push("Kitchen");
  }
  return Array.from(new Set(rooms));
}

function inferEcoCertifications(materials: string[], name: string): EcoCertification[] {
  const haystack = `${name} ${materials.join(" ")}`.toLowerCase();
  const certs: EcoCertification[] = [];
  if (/(compost|bagasse|areca|loofah|beeswax|paper|bio)/.test(haystack)) {
    certs.push({
      code: "AS 5810 / AS 4736",
      label: "Compostable Plant-Based Basis",
      standardBody: "Australian Composting Standards Scope",
      docUrl: "/our-impact",
    });
  }
  if (/(bamboo|wood|jute|cotton|paper)/.test(haystack)) {
    certs.push({
      code: "FSC 100%",
      label: "Responsibly Sourced Plant Fibre",
      standardBody: "Chain-of-Custody Timber & Bamboo",
      docUrl: "/our-impact",
    });
  }
  if (/(stainless|steel|glass)/.test(haystack)) {
    certs.push({
      code: "BPA-FREE",
      label: "Food-Grade Reusable Material",
      standardBody: "AS 2070 Food Contact Compliant",
      docUrl: "/our-impact",
    });
  }
  if (certs.length === 0) {
    certs.push({
      code: "Plastic-Free",
      label: `Primary material: ${materials.join(", ") || "Natural Fibre"}`,
      docUrl: "/our-impact",
    });
  }
  return certs;
}

function sanitizeImageUrl(url: string | undefined): string {
  if (!url || !url.trim()) return "/products/organic-living.jpg";
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/")) {
    return trimmed;
  }
  return `/product_images/${trimmed.split("/").pop()}`;
}

function mapLegacyProductToRecord(p: LegacyProduct): ProductRecord {
  const id = p.id || slugify(p.name);
  const priceCents = parsePriceToCents(p.price);
  const cats = p.categories?.length ? p.categories : p.category ? [p.category] : ["Kind Kitchen"];
  const mats = p.materials?.length ? p.materials : p.material ? [p.material] : ["Bamboo"];
  const rawImages = p.imageUrls?.length ? p.imageUrls : p.imageUrl ? [p.imageUrl] : [];
  const images = rawImages.length > 0 ? rawImages.map(sanitizeImageUrl) : ["/products/organic-living.jpg"];
  const stockNum = typeof p.stock === "number" ? p.stock : 40;
  const channel = inferChannel(cats);
  const roomTags = inferRoomTags(p.name, cats, mats);
  const ecoCertifications = inferEcoCertifications(mats, p.name);

  return {
    id,
    slug: slugify(p.name) || id,
    legacyFirebaseId: p.id,
    categorySlugs: cats.map(slugify),
    categoryNames: cats,
    name: p.name,
    descriptionMd: p.description,
    channel,
    basePriceAudCents: priceCents,
    subDiscountPct: 15,
    isSubscribable: channel !== "commercial",
    isBestseller: p.badge?.toLowerCase().includes("best") || p.rating >= 4.8,
    badge: p.badge || undefined,
    lifestyleImageUrl: images[1] || images[0],
    imageUrls: images,
    materials: mats,
    sizes: p.sizes?.length ? p.sizes : ["Standard"],
    roomTags,
    plasticItemsReplacedEst: 40,
    ecoCertifications,
    materialBreakdown: `Crafted primarily from ${mats.join(", ")}. See packaging for council kerbside recycling or home compostability details.`,
    avgRating: p.rating || 4.8,
    reviewCount: 24,
    isActive: true,
    variants: [
      {
        id: `${id}-default`,
        productId: id,
        sku: `MHE-${id.slice(0, 8).toUpperCase()}`,
        title: p.sizes?.[0] || "Standard Pack",
        priceAudCents: priceCents,
        weightGrams: 250,
        stockSydney: Math.ceil(stockNum / 2),
        stockBrisbane: Math.floor(stockNum / 2),
        lowStockThreshold: 10,
        imageUrl: images[0],
        isDefault: true,
      },
    ],
  };
}

function mapDbVariant(row: DbVariantRow): ProductVariantRecord {
  return {
    id: row.id,
    productId: row.product_id,
    sku: row.sku,
    title: row.title,
    priceAudCents: row.price_aud_cents,
    weightGrams: row.weight_grams,
    stockSydney: row.stock_sydney,
    stockBrisbane: row.stock_brisbane,
    lowStockThreshold: row.low_stock_threshold,
    imageUrl: row.image_url || "/products/organic-living.jpg",
    isDefault: row.is_default,
  };
}

function mapDbProduct(row: DbProductRow, categoryBySlug: Map<string, CategoryRecord>): ProductRecord {
  const catSlugs = row.category_slugs || [];
  const categoryNames = catSlugs
    .map((slug) => categoryBySlug.get(slug)?.name || slug)
    .filter(Boolean);

  return {
    id: row.id,
    slug: row.slug,
    legacyFirebaseId: row.legacy_firebase_id || undefined,
    categoryId: row.category_id || undefined,
    categorySlugs: catSlugs,
    categoryNames,
    name: row.name,
    subtitle: row.subtitle || undefined,
    descriptionMd: row.description_md,
    channel: row.channel,
    basePriceAudCents: row.base_price_aud_cents,
    compareAtPriceCents: row.compare_at_price_cents || undefined,
    subDiscountPct: row.sub_discount_pct ?? 15,
    isSubscribable: row.is_subscribable,
    isBestseller: row.is_bestseller,
    badge: row.badge || undefined,
    lifestyleImageUrl: row.lifestyle_image_url || undefined,
    imageUrls: row.image_urls || [],
    materials: row.materials || [],
    sizes: row.sizes || [],
    roomTags: row.room_tags || [],
    plasticItemsReplacedEst: row.plastic_items_replaced_est ?? 0,
    ecoCertifications: Array.isArray(row.eco_certifications) ? row.eco_certifications : [],
    materialBreakdown: row.material_breakdown || "",
    avgRating: Number(row.avg_rating ?? 0),
    reviewCount: row.review_count ?? 0,
    isActive: row.is_active,
    variants: (row.product_variants || []).map(mapDbVariant),
  };
}

/**
 * Fetches categories from Supabase when provisioned, falling back to SEED_CATEGORIES.
 */
export async function fetchCategories(): Promise<CategoryRecord[]> {
  const supabase = getSupabaseServerReadClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });

    if (!error && data && data.length > 0) {
      return (data as DbCategoryRow[]).map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        subtitle: row.subtitle || undefined,
        industry: row.industry || undefined,
        description: row.description || undefined,
        contents: row.contents || undefined,
        channel: row.channel,
        heroImageUrl: row.hero_image_url || "/products/organic-living.jpg",
        sortOrder: row.sort_order ?? 0,
      }));
    }
  }

  return SEED_CATEGORIES;
}

/**
 * Fetches active products + variants from Supabase -> Firebase -> local seed fallback.
 */
export async function fetchProducts(): Promise<ProductRecord[]> {
  const categories = await fetchCategories();
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));

  const supabase = getSupabaseServerReadClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("products")
      .select("*, product_variants(*)")
      .eq("is_active", true)
      .order("is_bestseller", { ascending: false });

    if (!error && data && data.length > 0) {
      return (data as DbProductRow[]).map((row) => mapDbProduct(row, categoryBySlug));
    }
  }

  if (isFirebaseConfigured()) {
    const legacy = await getFirebaseProducts();
    if (legacy.length > 0) {
      const mappedLegacy = legacy.map(mapLegacyProductToRecord);
      const seenSlugs = new Set(SEED_PRODUCTS.map((p) => p.slug));
      const merged = [
        ...SEED_PRODUCTS,
        ...mappedLegacy.filter((p) => !seenSlugs.has(p.slug)),
      ];
      return merged;
    }
  }

  return SEED_PRODUCTS;
}

/**
 * Resolves a single product by UUID, slug, or legacy Firebase ID.
 */
export async function fetchProductByIdOrSlug(idOrSlug: string): Promise<ProductRecord | null> {
  const products = await fetchProducts();
  return (
    products.find(
      (p) => p.id === idOrSlug || p.slug === idOrSlug || p.legacyFirebaseId === idOrSlug
    ) || null
  );
}

/**
 * Fetches approved Australian buyer reviews for a product.
 */
export async function fetchProductReviews(productId: string): Promise<ReviewRecord[]> {
  const supabase = getSupabaseServerReadClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .eq("product_id", productId)
      .eq("is_approved", true)
      .order("created_at", { ascending: false });

    if (!error && data && data.length > 0) {
      return data.map((r) => ({
        id: r.id,
        productId: r.product_id,
        authorName: r.author_name,
        suburbState: r.suburb_state,
        rating: r.rating,
        body: r.body,
        photoUrls: r.photo_urls || [],
        isVerifiedBuyer: r.is_verified_buyer,
        isApproved: r.is_approved,
        createdAt: r.created_at,
      }));
    }
  }

  return SEED_REVIEWS.filter((r) => r.productId === productId);
}

/**
 * Fetches blog posts from Supabase -> Firebase -> local seed fallback.
 */
export async function fetchBlogPosts(): Promise<BlogPostRecord[]> {
  const supabase = getSupabaseServerReadClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .eq("is_published", true)
      .order("published_date", { ascending: false });

    if (!error && data && data.length > 0) {
      return data.map((row) => ({
        id: row.id,
        slug: row.slug,
        category: row.category,
        title: row.title,
        heroImage: row.hero_image || "/images/blog/blog-hero.jpeg",
        authorName: row.author_name,
        authorImage: row.author_image || "/logo.png",
        linkedinLink: row.linkedin_link || undefined,
        date: row.published_date,
        readTime: row.read_time,
        sections: Array.isArray(row.sections) ? row.sections : [],
      }));
    }
  }

  if (isFirebaseConfigured()) {
    const legacy: LegacyBlogPost[] = await getFirebaseBlogPosts();
    if (legacy.length > 0) {
      const mapped = legacy.map((b) => ({
        id: b.id || b.slug,
        slug: b.slug,
        category: b.category,
        title: b.title,
        heroImage: sanitizeImageUrl(b.heroImage),
        authorName: b.authorName,
        authorImage: sanitizeImageUrl(b.authorImage),
        linkedinLink: b.linkedinLink,
        date: b.date,
        readTime: b.readTime,
        sections: b.sections,
      }));
      const seenSlugs = new Set(SEED_BLOG_POSTS.map((p) => p.slug));
      return [...SEED_BLOG_POSTS, ...mapped.filter((p) => !seenSlugs.has(p.slug))];
    }
  }

  return SEED_BLOG_POSTS;
}

export async function fetchBlogPostBySlug(slug: string): Promise<BlogPostRecord | null> {
  const posts = await fetchBlogPosts();
  return posts.find((p) => p.slug === slug || p.id === slug) || null;
}

export async function fetchRelatedBlogPosts(currentSlug: string): Promise<BlogPostRecord[]> {
  const posts = await fetchBlogPosts();
  return posts.filter((p) => p.slug !== currentSlug).slice(0, 3);
}
