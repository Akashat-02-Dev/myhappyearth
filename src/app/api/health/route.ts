// src/app/api/health/route.ts
import { NextResponse } from "next/server";
import {
  isFirebaseConfigured,
  isStripeConfigured,
  isStripeWebhookConfigured,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "myhappyearth-v2",
    integrations: {
      supabasePublic: isSupabaseConfigured(),
      supabaseAdmin: isSupabaseAdminConfigured(),
      stripe: isStripeConfigured(),
      stripeWebhook: isStripeWebhookConfigured(),
      firebaseLegacy: isFirebaseConfigured(),
    },
  });
}
