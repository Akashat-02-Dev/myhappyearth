// src/app/api/cart/sync/route.ts
import { NextResponse } from "next/server";
import { fetchProducts } from "@/lib/repositories/catalog";
import { calculateCheckoutTotals } from "@/lib/checkout/pricing";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";
import { isValidEmail, isValidUuid, sanitizeText } from "@/lib/security/sanitize";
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
  const ip = getClientIp(request);
  const limit = checkRateLimit(`cart-sync:${ip}`, {
    maxRequests: 60,
    windowMs: 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { synced: false, error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as CartSyncPayload;
    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    const items: CheckoutLineItemInput[] = rawItems.map((item) => ({
      productId: sanitizeText(item.productId, 128),
      variantId: sanitizeText(item.variantId, 128),
      quantity: Math.min(99, Math.max(1, Math.round(Number(item.quantity) || 1))),
      purchaseType: item.purchaseType === "subscription" ? "subscription" : "one_time",
      intervalWeeks: item.intervalWeeks === 4 || item.intervalWeeks === 12 ? item.intervalWeeks : 8,
      bundleGroupId: item.bundleGroupId ? sanitizeText(item.bundleGroupId, 64) : undefined,
    }));
    const sessionToken = sanitizeText(body.sessionToken, 128);
    const email = body.email && isValidEmail(body.email) ? body.email.trim() : undefined;
    const products = await fetchProducts();

    const calculation = calculateCheckoutTotals({
      items,
      products,
      quizKitDiscountApplied: Boolean(body.quizKitDiscountApplied),
    });

    const supabase = getSupabaseAdminClient();
    if (supabase && sessionToken.length >= 16) {
      const { data: cartRow } = await supabase
        .from("carts")
        .upsert(
          {
            session_token: sessionToken,
            email: email || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "session_token" }
        )
        .select("id")
        .single();

      if (cartRow?.id) {
        await supabase.from("cart_items").delete().eq("cart_id", cartRow.id);
        const dbItems = items.filter((item) => isValidUuid(item.variantId));
        if (dbItems.length > 0) {
          await supabase.from("cart_items").insert(
            dbItems.map((item) => ({
              cart_id: cartRow.id,
              variant_id: item.variantId,
              quantity: item.quantity,
              purchase_type: item.purchaseType,
              interval_weeks: item.purchaseType === "subscription" ? item.intervalWeeks || 8 : null,
              bundle_group_id: isValidUuid(item.bundleGroupId) ? item.bundleGroupId : null,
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
