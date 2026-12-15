// src/app/api/admin/seed/route.ts
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { syncCatalogToSupabase } from "@/lib/repositories/catalogSync";
import { requireAdminRequest } from "@/lib/security/adminAuth";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({
      configured: false,
      counts: null,
    });
  }

  try {
    const [categoriesRes, productsRes, variantsRes, blogsRes, reviewsRes] =
      await Promise.all([
        supabase.from("categories").select("*", { count: "exact", head: true }),
        supabase.from("products").select("*", { count: "exact", head: true }),
        supabase
          .from("product_variants")
          .select("*", { count: "exact", head: true }),
        supabase.from("blog_posts").select("*", { count: "exact", head: true }),
        supabase.from("reviews").select("*", { count: "exact", head: true }),
      ]);

    return NextResponse.json({
      configured: true,
      counts: {
        categories: categoriesRes.count ?? 0,
        products: productsRes.count ?? 0,
        variants: variantsRes.count ?? 0,
        blogs: blogsRes.count ?? 0,
        reviews: reviewsRes.count ?? 0,
      },
    });
  } catch (error) {
    console.error("GET /api/admin/seed failed:", error);
    return NextResponse.json(
      { configured: isSupabaseAdminConfigured(), counts: null },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Supabase secret key is not configured on the server. Set SUPABASE_SECRET_KEY first.",
      },
      { status: 503 }
    );
  }

  try {
    const summary = await syncCatalogToSupabase(supabase, {
      includeFirebase: true,
    });

    revalidatePath("/");
    revalidatePath("/products/shop");
    revalidatePath("/products/bundle");
    revalidatePath("/products/personal");
    revalidatePath("/products/commercial");
    revalidatePath("/impact");

    return NextResponse.json({ synced: true, summary });
  } catch (error) {
    console.error("POST /api/admin/seed failed:", error);
    return NextResponse.json(
      { error: "Failed to sync catalog to Supabase." },
      { status: 500 }
    );
  }
}
