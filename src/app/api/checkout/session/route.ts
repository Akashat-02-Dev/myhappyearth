// src/app/api/checkout/session/route.ts
import { NextResponse } from "next/server";
import { fetchProducts } from "@/lib/repositories/catalog";
import { calculateCheckoutTotals } from "@/lib/checkout/pricing";
import { AU_PAYMENT_METHOD_TYPES, getStripeServerClient } from "@/lib/stripe";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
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
  try {
    const body = (await request.json()) as CheckoutSessionRequestBody;
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Cart must contain at least one item." },
        { status: 400 }
      );
    }

    const products = await fetchProducts();
    const calculation = calculateCheckoutTotals({
      items: body.items,
      products,
      shippingMethod: body.shippingMethod,
      postcode: body.shippingAddress?.postcode,
      state: body.shippingAddress?.state,
      quizKitDiscountApplied: body.quizKitDiscountApplied,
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
          body.items.map((i) => ({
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
