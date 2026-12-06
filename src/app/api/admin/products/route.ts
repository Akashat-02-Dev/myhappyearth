// src/app/api/admin/products/route.ts
import { NextResponse } from "next/server";
import {
  getProducts,
  addProduct,
  updateProduct,
  deleteProduct,
  type Product,
} from "@/data/shopData";
import { assertSameOrigin, getVerifiedAdminSession } from "@/lib/security/adminAuth";
import { sanitizeSafeUrl, sanitizeText } from "@/lib/security/sanitize";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

async function authorize(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return null;
}

function sanitizeProductPayload(raw: Record<string, unknown>): Omit<Product, "id"> {
  const rawUrls = Array.isArray(raw.imageUrls)
    ? raw.imageUrls
        .map((u) => sanitizeSafeUrl(u, ""))
        .filter((u) => Boolean(u))
    : [];
  const primaryImg = rawUrls[0] || sanitizeSafeUrl(raw.imageUrl, "/products/organic-living.jpg");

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
    raw.stock === "" || raw.stock === undefined ? "" : Math.max(0, Number(raw.stock) || 0);

  return {
    name: sanitizeText(raw.name, 140),
    description: sanitizeText(raw.description, 2000),
    price: sanitizeText(raw.price, 32),
    rating: Number.isFinite(parsedRating) ? Math.min(5, Math.max(1, parsedRating)) : 5,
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
  const denied = await authorize(request);
  if (denied) return denied;

  const products = await getProducts();
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const denied = await authorize(request);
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

    const id = await addProduct(sanitized);

    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const numericPrice = parseFloat(sanitized.price.replace(/[^\d.]/g, "")) || 19.95;
      const slug = sanitized.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
      await supabase.from("products").upsert(
        {
          slug: `${slug}-${id.slice(0, 6)}`,
          legacy_firebase_id: id,
          name: sanitized.name,
          description_md: sanitized.description,
          channel: "personal",
          base_price_aud_cents: Math.round(numericPrice * 100),
          badge: sanitized.badge || null,
          image_urls: sanitized.imageUrls,
          materials: sanitized.materials,
          sizes: sanitized.sizes,
          avg_rating: sanitized.rating,
          is_active: true,
        },
        { onConflict: "legacy_firebase_id" }
      );
    }

    return NextResponse.json({ id, product: { id, ...sanitized } }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/products failed:", error);
    return NextResponse.json({ error: "Failed to create product." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = sanitizeText(body.id, 128);
    if (!id) {
      return NextResponse.json({ error: "Product id is required." }, { status: 400 });
    }
    const sanitized = sanitizeProductPayload(body);
    await updateProduct(id, sanitized);
    return NextResponse.json({ updated: true, product: { id, ...sanitized } });
  } catch (error) {
    console.error("PATCH /api/admin/products failed:", error);
    return NextResponse.json({ error: "Failed to update product." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const id = sanitizeText(searchParams.get("id"), 128);
    if (!id) {
      return NextResponse.json({ error: "Product id is required." }, { status: 400 });
    }
    await deleteProduct(id);
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/admin/products failed:", error);
    return NextResponse.json({ error: "Failed to delete product." }, { status: 500 });
  }
}
