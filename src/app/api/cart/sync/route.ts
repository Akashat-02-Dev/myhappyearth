// src/app/api/cart/sync/route.ts
import { NextResponse } from "next/server";
import { fetchProducts } from "@/lib/repositories/catalog";
import { calculateCheckoutTotals } from "@/lib/checkout/pricing";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import type { CheckoutLineItemInput } from "@/types/commerce";

interface CartSyncPayload {
  sessionToken: string;
  email?: string;
  items: CheckoutLineItemInput[];
  quizKitDiscountApplied?: boolean;
}

/**
 * Merges and validates a guest or authenticated cart against live catalog pricing
 * and multi-warehouse stock, persisting to Supabase `carts` / `cart_items` when provisioned.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CartSyncPayload;
    const items = Array.isArray(body.items) ? body.items : [];
    const products = await fetchProducts();

    const calculation = calculateCheckoutTotals({
      items,
      products,
      quizKitDiscountApplied: body.quizKitDiscountApplied,
    });

    const supabase = getSupabaseAdminClient();
    if (supabase && body.sessionToken) {
      const { data: cartRow } = await supabase
        .from("carts")
        .upsert(
          {
            session_token: body.sessionToken,
            email: body.email || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "session_token" }
        )
        .select("id")
        .single();

      if (cartRow?.id) {
        await supabase.from("cart_items").delete().eq("cart_id", cartRow.id);
        if (items.length > 0) {
          await supabase.from("cart_items").insert(
            items.map((item) => ({
              cart_id: cartRow.id,
              variant_id: item.variantId,
              quantity: item.quantity,
              purchase_type: item.purchaseType,
              interval_weeks: item.purchaseType === "subscription" ? item.intervalWeeks || 8 : null,
              bundle_group_id: item.bundleGroupId || null,
            }))
          );
        }
      }
    }

    return NextResponse.json({
      synced: true,
      calculation,
    });
  } catch (error) {
    console.error("POST /api/cart/sync failed:", error);
    return NextResponse.json(
      { synced: false, error: "Cart sync failed" },
      { status: 500 }
    );
  }
}
