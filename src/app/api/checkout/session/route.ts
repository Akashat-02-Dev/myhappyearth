// src/app/api/checkout/session/route.ts
import { NextResponse } from "next/server";
import { fetchProducts } from "@/lib/repositories/catalog";
import { calculateCheckoutTotals } from "@/lib/checkout/pricing";
import { AU_PAYMENT_METHOD_TYPES, getStripeServerClient } from "@/lib/stripe";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";
import { isValidAuPostcode, isValidEmail, sanitizeText } from "@/lib/security/sanitize";
import type { CheckoutLineItemInput } from "@/types/commerce";

interface CheckoutSessionRequestBody {
  email?: string;
  items: CheckoutLineItemInput[];
  shippingMethod?: "standard" | "express";
  shippingAddress?: {
    line1?: string;
    suburb?: string;
    state?: string;
    postcode?: string;
  };
  quizKitDiscountApplied?: boolean;
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`checkout:${ip}`, {
    maxRequests: 20,
    windowMs: 10 * 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many checkout attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as CheckoutSessionRequestBody;
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
      return NextResponse.json(
        { error: "Cart must contain between 1 and 50 line items." },
        { status: 400 }
      );
    }

    if (body.email && !isValidEmail(body.email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (body.shippingAddress?.postcode && !isValidAuPostcode(body.shippingAddress.postcode)) {
      return NextResponse.json(
        { error: "Please enter a valid 4-digit Australian postcode." },
        { status: 400 }
      );
    }

    const sanitizedItems: CheckoutLineItemInput[] = body.items.map((item) => ({
      productId: sanitizeText(item.productId, 128),
      variantId: sanitizeText(item.variantId, 128),
      quantity: Math.min(99, Math.max(1, Math.round(Number(item.quantity) || 1))),
      purchaseType: item.purchaseType === "subscription" ? "subscription" : "one_time",
      intervalWeeks: item.intervalWeeks === 4 || item.intervalWeeks === 12 ? item.intervalWeeks : 8,
      bundleGroupId: item.bundleGroupId ? sanitizeText(item.bundleGroupId, 64) : undefined,
    }));

    const products = await fetchProducts();
    const calculation = calculateCheckoutTotals({
      items: sanitizedItems,
      products,
      shippingMethod: body.shippingMethod === "express" ? "express" : "standard",
      postcode: sanitizeText(body.shippingAddress?.postcode, 10),
      state: sanitizeText(body.shippingAddress?.state, 10),
      quizKitDiscountApplied: Boolean(body.quizKitDiscountApplied),
    });

    if (calculation.totalCents <= 0) {
      return NextResponse.json(
        { error: "Unable to calculate valid AUD order total." },
        { status: 400 }
      );
    }

    const stripe = getStripeServerClient();
    const orderNumber = `MHE-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;

    // Simulated test-mode response when STRIPE_SECRET_KEY has not been provisioned yet
    if (!stripe) {
      return NextResponse.json({
        mode: "simulated_local",
        orderNumber,
        clientSecret: null,
        paymentMethods: [...AU_PAYMENT_METHOD_TYPES, "apple_pay", "google_pay"],
        calculation,
      });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: calculation.totalCents,
      currency: "aud",
      automatic_payment_methods: { enabled: true },
      receipt_email: body.email,
      metadata: {
        order_number: orderNumber,
        dispatch_warehouse: calculation.dispatchWarehouse,
        gst_cents: String(calculation.gstCents),
        abn_tax_invoice: String(calculation.abnTaxInvoiceRequired),
        items_json: JSON.stringify(
          sanitizedItems.map((i) => ({
            v: i.variantId,
            q: i.quantity,
          }))
        ).slice(0, 480),
      },
    });

    const supabase = getSupabaseAdminClient();
    if (supabase && body.email) {
      await supabase.from("orders").insert({
        order_number: orderNumber,
        email: body.email,
        status: "pending",
        subtotal_cents: calculation.subtotalCents,
        discount_cents: calculation.discountCents,
        shipping_cents: calculation.shippingCents,
        gst_cents: calculation.gstCents,
        total_cents: calculation.totalCents,
        stripe_payment_intent_id: paymentIntent.id,
        dispatch_warehouse: calculation.dispatchWarehouse,
        shipping_address: body.shippingAddress || {},
        abn_invoice_issued: calculation.abnTaxInvoiceRequired,
      });
    }

    return NextResponse.json({
      mode: "stripe_live",
      orderNumber,
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
      calculation,
    });
  } catch (error) {
    console.error("POST /api/checkout/session failed:", error);
    return NextResponse.json(
      { error: "Failed to initialize checkout session." },
      { status: 500 }
    );
  }
}
