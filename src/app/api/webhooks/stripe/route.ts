// src/app/api/webhooks/stripe/route.ts
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripeServerClient } from "@/lib/stripe";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { isStripeWebhookConfigured } from "@/lib/env";
import { isValidUuid } from "@/lib/security/sanitize";

async function handlePaymentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return;

  const { data: existingOrder } = await supabase
    .from("orders")
    .select("id, status, dispatch_warehouse")
    .eq("stripe_payment_intent_id", paymentIntent.id)
    .maybeSingle();

  // Idempotency guard: do not decrement stock twice for the same PaymentIntent
  if (existingOrder?.status === "paid") {
    return;
  }

  const warehouse =
    existingOrder?.dispatch_warehouse ||
    paymentIntent.metadata?.dispatch_warehouse ||
    "SYD_NSW_2120";

  if (existingOrder) {
    await supabase
      .from("orders")
      .update({ status: "paid" })
      .eq("id", existingOrder.id);
  }

  const rawItems = paymentIntent.metadata?.items_json;
  if (rawItems) {
    try {
      const parsed = JSON.parse(rawItems) as Array<{ v?: unknown; q?: unknown }>;
      if (Array.isArray(parsed)) {
        for (const item of parsed.slice(0, 50)) {
          const qty = Math.min(99, Math.max(0, Math.round(Number(item?.q) || 0)));
          if (isValidUuid(item?.v) && qty > 0) {
            await supabase.rpc("decrement_variant_stock", {
              p_variant_id: item.v.trim(),
              p_warehouse: warehouse === "BNE_QLD_4207" ? "BNE_QLD_4207" : "SYD_NSW_2120",
              p_qty: qty,
            });
          }
        }
      }
    } catch {
      console.error("Invalid items_json metadata on PaymentIntent:", paymentIntent.id);
    }
  }
}

export async function POST(request: Request) {
  const stripe = getStripeServerClient();
  if (!stripe || !isStripeWebhookConfigured()) {
    return NextResponse.json(
      {
        received: false,
        message: "Stripe webhook keys not configured yet.",
      },
      { status: 501 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header" }, { status: 400 });
  }

  const rawBody = await request.text();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "payment_intent.succeeded":
        await handlePaymentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;
      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        const supabase = getSupabaseAdminClient();
        const subscriptionId =
          typeof invoice.parent?.subscription_details?.subscription === "string"
            ? invoice.parent.subscription_details.subscription
            : null;
        if (supabase && subscriptionId) {
          await supabase
            .from("subscriptions")
            .update({ status: "active" })
            .eq("stripe_subscription_id", subscriptionId);
        }
        break;
      }
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const supabase = getSupabaseAdminClient();
        if (supabase) {
          const mappedStatus =
            sub.pause_collection
              ? "paused"
              : sub.status === "canceled"
                ? "cancelled"
                : "active";
          await supabase
            .from("subscriptions")
            .update({ status: mappedStatus })
            .eq("stripe_subscription_id", sub.id);
        }
        break;
      }
      default:
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Error processing Stripe webhook:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
