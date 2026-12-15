// src/app/api/admin/products/route.ts
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { SEED_CATEGORIES } from "@/data/catalogSeed";
import {
  addProduct,
  deleteProduct,
  updateProduct,
  type Product,
} from "@/data/shopData";
import { isFirebaseConfigured } from "@/lib/env";
import { fetchProducts } from "@/lib/repositories/catalog";
import {
  formatPriceFromCents,
  inferChannel,
  inferEcoCertifications,
  inferRoomTags,
  parsePriceToCents,
  slugify,
} from "@/lib/repositories/catalogUtils";
import { requireAdminRequest } from "@/lib/security/adminAuth";
import {
  isValidUuid,
  sanitizeSafeUrl,
  sanitizeText,
} from "@/lib/security/sanitize";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

interface AdminProductResponse extends Product {
  slug?: string;
  legacyFirebaseId?: string;
  source?: "supabase" | "fallback";
}

function revalidateCatalogPaths(slug?: string) {
  revalidatePath("/");
  revalidatePath("/products/shop");
  revalidatePath("/products/bundle");
  revalidatePath("/products/personal");
  revalidatePath("/products/commercial");
  if (slug) {
    revalidatePath(`/productDetails/${slug}`);
  }
}

function sanitizeProductPayload(raw: Record<string, unknown>): Omit<Product, "id"> {
  const rawUrls = Array.isArray(raw.imageUrls)
    ? raw.imageUrls
        .map((u) => sanitizeSafeUrl(u, ""))
        .filter((u) => Boolean(u))
    : [];
  const primaryImg =
    rawUrls[0] || sanitizeSafeUrl(raw.imageUrl, "/products/organic-living.jpg");

  const categories = Array.isArray(raw.categories)
    ? raw.categories.map((c) => sanitizeText(c, 60)).filter(Boolean)
    : [];
  const materials = Array.isArray(raw.materials)
    ? raw.materials.map((m) => sanitizeText(m, 60)).filter(Boolean)
    : [];
  const sizes = Array.isArray(raw.sizes)
    ? raw.sizes.map((s) => sanitizeText(s, 40)).filter(Boolean)
    : [];

  const parsedRating = Number(raw.rating ?? 5);
  const parsedStock =
    raw.stock === "" || raw.stock === undefined
      ? ""
      : Math.max(0, Math.round(Number(raw.stock) || 0));

  return {
    name: sanitizeText(raw.name, 140),
    description: sanitizeText(raw.description, 2000),
    price: sanitizeText(raw.price, 32),
    rating: Number.isFinite(parsedRating)
      ? Math.min(5, Math.max(1, parsedRating))
      : 5,
    imageUrl: primaryImg,
    imageUrls: rawUrls.length > 0 ? rawUrls : [primaryImg],
    badge: sanitizeText(raw.badge, 40),
    category: categories[0] || sanitizeText(raw.category, 60),
    categories,
    material: materials[0] || sanitizeText(raw.material, 60),
    materials,
    sizes,
    stock: parsedStock,
  };
}

export async function GET(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const [{ data: dbProducts, error }, { data: dbCategories }] =
      await Promise.all([
        supabase
          .from("products")
          .select("*, product_variants(*)")
          .order("created_at", { ascending: false }),
        supabase.from("categories").select("slug, name"),
      ]);

    if (!error && dbProducts && dbProducts.length > 0) {
      const catNameBySlug = new Map<string, string>(
        SEED_CATEGORIES.map((c) => [c.slug, c.name])
      );
      for (const c of dbCategories || []) {
        catNameBySlug.set(c.slug as string, c.name as string);
      }

      const products: AdminProductResponse[] = dbProducts.map((row) => {
        const catSlugs: string[] = Array.isArray(row.category_slugs)
          ? row.category_slugs
          : [];
        const categories = catSlugs
          .map((s) => catNameBySlug.get(s) || s)
          .filter(Boolean);
        const variants = Array.isArray(row.product_variants)
          ? row.product_variants
          : [];
        const totalStock = variants.reduce(
          (sum: number, v: { stock_sydney?: number; stock_brisbane?: number }) =>
            sum + (v.stock_sydney || 0) + (v.stock_brisbane || 0),
          0
        );
        const imageUrls: string[] = Array.isArray(row.image_urls)
          ? row.image_urls
          : [];
        const primaryUrl =
          imageUrls[0] ||
          (row.lifestyle_image_url as string | null) ||
          "/products/organic-living.jpg";
        const materials: string[] = Array.isArray(row.materials)
          ? row.materials
          : [];

        return {
          id: row.id as string,
          slug: row.slug as string,
          legacyFirebaseId: (row.legacy_firebase_id as string | null) || undefined,
          source: "supabase",
          name: row.name as string,
          description: (row.description_md as string) || "",
          price: formatPriceFromCents(Number(row.base_price_aud_cents || 0)),
          rating: Number(row.avg_rating ?? 5),
          imageUrl: primaryUrl,
          imageUrls: imageUrls.length > 0 ? imageUrls : [primaryUrl],
          badge: (row.badge as string | null) || "",
          category: categories[0] || "",
          categories,
          material: materials[0] || "",
          materials,
          sizes: Array.isArray(row.sizes) ? (row.sizes as string[]) : [],
          stock: totalStock,
        };
      });

      return NextResponse.json({ products, source: "supabase" });
    }
  }

  // Fallback: return live website catalog (Firebase + SEED_PRODUCTS) so admin can see/edit all items
  const fallbackProducts = await fetchProducts();
  const mapped: AdminProductResponse[] = fallbackProducts.map((p) => ({
    id: p.id,
    slug: p.slug,
    legacyFirebaseId: p.legacyFirebaseId,
    source: "fallback",
    name: p.name,
    description: p.descriptionMd,
    price: formatPriceFromCents(p.basePriceAudCents),
    rating: p.avgRating,
    imageUrl: p.imageUrls[0] || p.lifestyleImageUrl || "/products/organic-living.jpg",
    imageUrls:
      p.imageUrls.length > 0
        ? p.imageUrls
        : [p.lifestyleImageUrl || "/products/organic-living.jpg"],
    badge: p.badge || "",
    category: p.categoryNames[0] || "",
    categories: p.categoryNames,
    material: p.materials[0] || "",
    materials: p.materials,
    sizes: p.sizes,
    stock: p.variants.reduce(
      (sum, v) => sum + v.stockSydney + v.stockBrisbane,
      0
    ),
  }));

  return NextResponse.json({ products: mapped, source: "fallback" });
}

export async function POST(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const sanitized = sanitizeProductPayload(body);
    if (!sanitized.name || !sanitized.price) {
      return NextResponse.json(
        { error: "Product name and price are required." },
        { status: 400 }
      );
    }

    let firebaseId: string | undefined;
    if (isFirebaseConfigured()) {
      try {
        firebaseId = await addProduct(sanitized);
      } catch (err) {
        console.warn("Firebase addProduct skipped:", err);
      }
    }

    let createdId = firebaseId || `prod-${Date.now()}`;
    let createdSlug = slugify(sanitized.name) || createdId;

    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const priceCents = parsePriceToCents(sanitized.price);
      const cats = sanitized.categories?.length
        ? sanitized.categories
        : sanitized.category
          ? [sanitized.category]
          : ["Kind Kitchen"];
      const catSlugs = cats.map(slugify);
      const mats = sanitized.materials?.length
        ? sanitized.materials
        : sanitized.material
          ? [sanitized.material]
          : ["Bamboo"];
      const uniqueSuffix = (firebaseId || Date.now().toString(36)).slice(0, 6);
      createdSlug = `${slugify(sanitized.name) || "product"}-${uniqueSuffix}`;

      let primaryCatId: string | null = null;
      if (catSlugs[0]) {
        const { data: catRow } = await supabase
          .from("categories")
          .select("id")
          .eq("slug", catSlugs[0])
          .maybeSingle();
        primaryCatId = (catRow?.id as string | undefined) ?? null;
      }

      const { data: insertedProd, error: prodErr } = await supabase
        .from("products")
        .upsert(
          {
            slug: createdSlug,
            legacy_firebase_id: firebaseId ?? null,
            category_id: primaryCatId,
            category_slugs: catSlugs,
            name: sanitized.name,
            description_md: sanitized.description,
            channel: inferChannel(cats),
            base_price_aud_cents: priceCents,
            badge: sanitized.badge || null,
            lifestyle_image_url:
              sanitized.imageUrls?.[1] || sanitized.imageUrl || null,
            image_urls: sanitized.imageUrls,
            materials: mats,
            sizes: sanitized.sizes,
            room_tags: inferRoomTags(sanitized.name, cats, mats),
            eco_certifications: inferEcoCertifications(mats, sanitized.name),
            avg_rating: sanitized.rating,
            is_active: true,
          },
          { onConflict: "slug" }
        )
        .select("id, slug")
        .single();

      if (prodErr) throw prodErr;
      createdId = insertedProd.id as string;
      createdSlug = insertedProd.slug as string;

      const stockTotal = typeof sanitized.stock === "number" ? sanitized.stock : 40;
      const { error: varErr } = await supabase.from("product_variants").insert({
        product_id: createdId,
        sku: `MHE-${createdSlug.slice(0, 12).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`,
        title: sanitized.sizes?.[0] || "Standard",
        price_aud_cents: priceCents,
        weight_grams: 250,
        stock_sydney: Math.ceil(stockTotal / 2),
        stock_brisbane: Math.floor(stockTotal / 2),
        image_url: sanitized.imageUrl,
        is_default: true,
      });
      if (varErr) throw varErr;
    }

    revalidateCatalogPaths(createdSlug);

    return NextResponse.json(
      { id: createdId, product: { id: createdId, slug: createdSlug, ...sanitized } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/products failed:", error);
    return NextResponse.json(
      { error: "Failed to create product." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = sanitizeText(body.id, 128);
    const bodySlug = sanitizeText(body.slug, 140);
    const legacyFirebaseIdBody = sanitizeText(body.legacyFirebaseId, 128);

    if (!id) {
      return NextResponse.json(
        { error: "Product id is required." },
        { status: 400 }
      );
    }

    const sanitized = sanitizeProductPayload(body);
    let updatedSlug = bodySlug || slugify(sanitized.name);
    let legacyFbId = legacyFirebaseIdBody;

    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const priceCents = parsePriceToCents(sanitized.price);
      const cats = sanitized.categories?.length
        ? sanitized.categories
        : sanitized.category
          ? [sanitized.category]
          : ["Kind Kitchen"];
      const catSlugs = cats.map(slugify);
      const mats = sanitized.materials?.length
        ? sanitized.materials
        : sanitized.material
          ? [sanitized.material]
          : ["Bamboo"];

      let primaryCatId: string | null = null;
      if (catSlugs[0]) {
        const { data: catRow } = await supabase
          .from("categories")
          .select("id")
          .eq("slug", catSlugs[0])
          .maybeSingle();
        primaryCatId = (catRow?.id as string | undefined) ?? null;
      }

      // Locate existing row by UUID, legacy_firebase_id, or slug
      let existingRow: { id: string; slug: string; legacy_firebase_id: string | null } | null =
        null;

      if (isValidUuid(id)) {
        const { data } = await supabase
          .from("products")
          .select("id, slug, legacy_firebase_id")
          .eq("id", id)
          .maybeSingle();
        existingRow = data;
      }
      if (!existingRow) {
        const { data } = await supabase
          .from("products")
          .select("id, slug, legacy_firebase_id")
          .eq("legacy_firebase_id", id)
          .maybeSingle();
        existingRow = data;
      }
      if (!existingRow && bodySlug) {
        const { data } = await supabase
          .from("products")
          .select("id, slug, legacy_firebase_id")
          .eq("slug", bodySlug)
          .maybeSingle();
        existingRow = data;
      }

      const productFields = {
        category_id: primaryCatId,
        category_slugs: catSlugs,
        name: sanitized.name,
        description_md: sanitized.description,
        channel: inferChannel(cats),
        base_price_aud_cents: priceCents,
        badge: sanitized.badge || null,
        lifestyle_image_url:
          sanitized.imageUrls?.[1] || sanitized.imageUrl || null,
        image_urls: sanitized.imageUrls,
        materials: mats,
        sizes: sanitized.sizes,
        room_tags: inferRoomTags(sanitized.name, cats, mats),
        eco_certifications: inferEcoCertifications(mats, sanitized.name),
        avg_rating: sanitized.rating,
        is_active: true,
        updated_at: new Date().toISOString(),
      };

      let targetProductId: string;
      if (existingRow) {
        const { error: updateErr } = await supabase
          .from("products")
          .update(productFields)
          .eq("id", existingRow.id);
        if (updateErr) throw updateErr;
        targetProductId = existingRow.id;
        updatedSlug = existingRow.slug;
        legacyFbId = legacyFbId || existingRow.legacy_firebase_id || "";
      } else {
        const fallbackSlug =
          bodySlug || `${slugify(sanitized.name) || "product"}-${id.slice(0, 6)}`;
        const { data: upserted, error: upsertErr } = await supabase
          .from("products")
          .upsert(
            {
              slug: fallbackSlug,
              legacy_firebase_id: !id.startsWith("prod-") && !isValidUuid(id) ? id : null,
              ...productFields,
            },
            { onConflict: "slug" }
          )
          .select("id, slug")
          .single();
        if (upsertErr) throw upsertErr;
        targetProductId = upserted.id as string;
        updatedSlug = upserted.slug as string;
      }

      // Sync default variant price, primary image, and stock
      const { data: existingVariants } = await supabase
        .from("product_variants")
        .select("id, is_default")
        .eq("product_id", targetProductId);

      const defaultVariant =
        existingVariants?.find((v) => v.is_default) || existingVariants?.[0];

      const stockUpdate =
        typeof sanitized.stock === "number"
          ? {
              stock_sydney: Math.ceil(sanitized.stock / 2),
              stock_brisbane: Math.floor(sanitized.stock / 2),
            }
          : {};

      if (defaultVariant) {
        const { error: varUpdateErr } = await supabase
          .from("product_variants")
          .update({
            price_aud_cents: priceCents,
            image_url: sanitized.imageUrl,
            ...stockUpdate,
          })
          .eq("id", defaultVariant.id);
        if (varUpdateErr) throw varUpdateErr;
      } else {
        const stockTotal = typeof sanitized.stock === "number" ? sanitized.stock : 40;
        const { error: varInsertErr } = await supabase
          .from("product_variants")
          .insert({
            product_id: targetProductId,
            sku: `MHE-${updatedSlug.slice(0, 12).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`,
            title: sanitized.sizes?.[0] || "Standard",
            price_aud_cents: priceCents,
            weight_grams: 250,
            stock_sydney: Math.ceil(stockTotal / 2),
            stock_brisbane: Math.floor(stockTotal / 2),
            image_url: sanitized.imageUrl,
            is_default: true,
          });
        if (varInsertErr) throw varInsertErr;
      }
    }

    const fbTargetId =
      legacyFbId || (!id.startsWith("prod-") && !isValidUuid(id) ? id : "");
    if (fbTargetId && isFirebaseConfigured()) {
      try {
        await updateProduct(fbTargetId, sanitized);
      } catch (err) {
        console.warn("Firebase updateProduct skipped:", err);
      }
    }

    revalidateCatalogPaths(updatedSlug);

    return NextResponse.json({
      updated: true,
      product: { id, slug: updatedSlug, ...sanitized },
    });
  } catch (error) {
    console.error("PATCH /api/admin/products failed:", error);
    return NextResponse.json(
      { error: "Failed to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const id = sanitizeText(searchParams.get("id"), 128);
    if (!id) {
      return NextResponse.json(
        { error: "Product id is required." },
        { status: 400 }
      );
    }

    let legacyFbId = !id.startsWith("prod-") && !isValidUuid(id) ? id : "";
    let deletedSlug: string | undefined;

    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const lookupCol = isValidUuid(id) ? "id" : "legacy_firebase_id";
      const { data: target } = await supabase
        .from("products")
        .select("id, slug, legacy_firebase_id")
        .eq(lookupCol, id)
        .maybeSingle();

      if (target) {
        deletedSlug = target.slug as string;
        if (target.legacy_firebase_id) {
          legacyFbId = target.legacy_firebase_id as string;
        }
        const { error: delErr } = await supabase
          .from("products")
          .delete()
          .eq("id", target.id);
        if (delErr) {
          // If referenced by historical order_items, archive instead of failing
          await supabase
            .from("products")
            .update({ is_active: false, updated_at: new Date().toISOString() })
            .eq("id", target.id);
        }
      }
    }

    if (legacyFbId && isFirebaseConfigured()) {
      try {
        await deleteProduct(legacyFbId);
      } catch (err) {
        console.warn("Firebase deleteProduct skipped:", err);
      }
    }

    revalidateCatalogPaths(deletedSlug);

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/admin/products failed:", error);
    return NextResponse.json(
      { error: "Failed to delete product." },
      { status: 500 }
    );
  }
}
