// src/lib/stripe.ts
import Stripe from "stripe";
import { isStripeConfigured } from "@/lib/env";

export const FREE_SHIPPING_THRESHOLD_CENTS = 7900; // A$79.00
export const FREE_GIFT_THRESHOLD_CENTS = 12000; // A$120.00
export const ABN_TAX_INVOICE_THRESHOLD_CENTS = 8250; // A$82.50 ATO threshold
export const STANDARD_AUSPOST_SHIPPING_CENTS = 995; // A$9.95 flat fallback
export const EXPRESS_AUSPOST_SHIPPING_CENTS = 1495; // A$14.95 express fallback

/**
 * Stripe Australia Payment Element configuration supporting Card, Apple Pay,
 * Google Pay (via automatic_payment_methods / wallets) and Afterpay.
 */
export const AU_PAYMENT_METHOD_TYPES = [
  "card",
  "afterpay_clearpay",
  "zip",
] as const;

let stripeInstance: Stripe | null = null;

/**
 * Returns a lazy singleton Stripe SDK instance configured for server routes,
 * or null when STRIPE_SECRET_KEY is not set.
 */
export function getStripeServerClient(): Stripe | null {
  if (!isStripeConfigured()) {
    return null;
  }

  if (!stripeInstance) {
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      typescript: true,
    });
  }

  return stripeInstance;
}

/**
 * Computes the 10% GST component from a GST-inclusive AUD amount in cents
 * per Australian Consumer Law (1/11th of the total GST-inclusive price).
 */
export function calculateGstFromInclusiveCents(totalInclusiveCents: number): number {
  if (totalInclusiveCents <= 0) return 0;
  return Math.round(totalInclusiveCents / 11);
}

/**
 * Formats AUD cents cleanly as A$XX.XX.
 */
export function formatAudCents(cents: number): string {
  const dollars = (cents / 100).toFixed(2);
  return `A$${dollars}`;
}

/**
 * Computes 4 interest-free Afterpay instalment text from AUD cents.
 */
export function formatAfterpayInstalment(cents: number): string {
  const perInstalment = Math.round(cents / 4);
  return formatAudCents(perInstalment);
}
