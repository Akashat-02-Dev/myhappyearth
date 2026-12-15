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

function formatSeedError(err: unknown): string {
  const e = err as {
    message?: string;
    code?: string;
    hint?: string;
    details?: string;
  } | null;

  const message = e?.message || (err instanceof Error ? err.message : "Unknown error");
  const code = e?.code || "";

  if (
    code === "42P01" ||
    code === "PGRST205" ||
    /does not exist|Could not find the table/i.test(message)
  ) {
    return "Supabase tables do not exist yet. Run supabase/migrations/001_initial_schema.sql and 002_security_hardening.sql in Supabase SQL Editor first.";
  }

  if (
    code === "42501" ||
    /permission denied for (table|schema|relation|function)/i.test(message)
  ) {
    return `Database table permission error (${message}). Run the latest supabase/migrations/002_security_hardening.sql in Supabase SQL Editor to grant service_role and storefront privileges.`;
  }

  if (/Invalid API key|JWT|401|403/i.test(message)) {
    return `Supabase rejected server credentials (${message}). Verify SUPABASE_URL and SUPABASE_SECRET_KEY in Hostinger.`;
  }

  return `Sync failed: ${message}${code ? ` (${code})` : ""}${e?.hint ? ` — ${e.hint}` : ""}`;
}

export async function POST(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Supabase secret key is not configured on the server. Set SUPABASE_URL and SUPABASE_SECRET_KEY first.",
      },
      { status: 503 }
    );
  }

  try {
    const summary = await syncCatalogToSupabase(supabase, {
      includeFirebase: true,
    });

    try {
      revalidatePath("/");
      revalidatePath("/products/shop");
      revalidatePath("/products/bundle");
      revalidatePath("/products/personal");
      revalidatePath("/products/commercial");
      revalidatePath("/impact");
    } catch {
      // Non-fatal if revalidation runs outside request cache scope
    }

    return NextResponse.json({ synced: true, summary });
  } catch (error) {
    console.error("POST /api/admin/seed failed:", error);
    return NextResponse.json(
      { error: formatSeedError(error) },
      { status: 500 }
    );
  }
}
