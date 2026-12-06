// src/app/api/admin/fulfillment/route.ts
import { NextResponse } from "next/server";
import { assertSameOrigin, getVerifiedAdminSession } from "@/lib/security/adminAuth";
import { sanitizeText } from "@/lib/security/sanitize";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { SEED_PRODUCTS, SEED_REVIEWS } from "@/data/catalogSeed";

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

export async function GET(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const [{ data: orders }, { data: reviews }, { data: variants }] = await Promise.all([
      supabase
        .from("orders")
        .select("id, order_number, email, status, total_cents, dispatch_warehouse, auspost_tracking_number, shipping_address, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("reviews")
        .select("id, product_id, author_name, suburb_state, rating, body, is_approved, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("product_variants")
        .select("sku, title, stock_sydney, stock_brisbane, low_stock_threshold"),
    ]);

    if (orders && reviews && variants) {
      return NextResponse.json({
        source: "supabase",
        orders: orders.map((o) => ({
          id: o.id,
          orderNumber: o.order_number,
          customer: o.email,
          suburbState: `${(o.shipping_address as Record<string, string>)?.suburb || ""}, ${(o.shipping_address as Record<string, string>)?.state || "AU"}`,
          warehouse: o.dispatch_warehouse || "SYD_NSW_2120",
          totalCents: o.total_cents,
          status: o.status,
          trackingNumber: o.auspost_tracking_number || "",
        })),
        reviews: reviews.map((r) => ({
          id: r.id,
          productId: r.product_id,
          authorName: r.author_name,
          suburbState: r.suburb_state,
          rating: r.rating,
          body: r.body,
          isApproved: r.is_approved,
        })),
        lowStockAlerts: variants.filter(
          (v) =>
            v.stock_sydney <= v.low_stock_threshold ||
            v.stock_brisbane <= v.low_stock_threshold
        ),
      });
    }
  }

  const lowStockAlerts = SEED_PRODUCTS.flatMap((p) =>
    p.variants
      .filter(
        (v) =>
          v.stockSydney <= v.lowStockThreshold ||
          v.stockBrisbane <= v.lowStockThreshold
      )
      .map((v) => ({
        sku: v.sku,
        title: `${p.name} (${v.title})`,
        stock_sydney: v.stockSydney,
        stock_brisbane: v.stockBrisbane,
        low_stock_threshold: v.lowStockThreshold,
      }))
  );

  return NextResponse.json({
    source: "local_preview",
    orders: [
      {
        id: "ord-1",
        orderNumber: "MHE-2026-00481",
        customer: "Hannah M.",
        suburbState: "Newtown, NSW 2042",
        warehouse: "SYD_NSW_2120",
        totalCents: 8490,
        status: "paid",
        trackingNumber: "",
      },
      {
        id: "ord-2",
        orderNumber: "MHE-2026-00482",
        customer: "Chloe W.",
        suburbState: "Paddington, QLD 4064",
        warehouse: "BNE_QLD_4207",
        totalCents: 12490,
        status: "packed",
        trackingNumber: "AP-3391082741AU",
      },
    ],
    reviews: SEED_REVIEWS,
    lowStockAlerts,
  });
}

export async function PATCH(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;

  try {
    const body = (await request.json()) as {
      action?: "update_tracking" | "toggle_review";
      id?: string;
      trackingNumber?: string;
      isApproved?: boolean;
    };

    const id = sanitizeText(body.id, 128);
    if (!id || !body.action) {
      return NextResponse.json({ error: "Invalid fulfillment action." }, { status: 400 });
    }

    const supabase = getSupabaseAdminClient();
    if (body.action === "update_tracking") {
      const tracking = sanitizeText(body.trackingNumber, 64);
      if (supabase) {
        await supabase
          .from("orders")
          .update({
            auspost_tracking_number: tracking,
            status: tracking ? "shipped" : "packed",
          })
          .eq("id", id);
      }
      return NextResponse.json({ updated: true, trackingNumber: tracking });
    }

    if (body.action === "toggle_review") {
      const approved = Boolean(body.isApproved);
      if (supabase) {
        await supabase
          .from("reviews")
          .update({ is_approved: approved })
          .eq("id", id);
      }
      return NextResponse.json({ updated: true, isApproved: approved });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (error) {
    console.error("PATCH /api/admin/fulfillment failed:", error);
    return NextResponse.json({ error: "Update failed." }, { status: 500 });
  }
}
