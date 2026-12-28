// src/app/checkout/page.tsx
"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import {
  ArrowLeft,
  Lock,
  Truck,
  ShieldCheck,
  MapPin,
  CreditCard,
  CheckCircle2,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { computeCartSummary, useCartStore } from "@/store/useCartStore";
import {
  ABN_TAX_INVOICE_THRESHOLD_CENTS,
  calculateGstFromInclusiveCents,
  formatAfterpayInstalment,
  formatAudCents,
} from "@/lib/stripe";

interface ShippingRate {
  id: "standard" | "express";
  label: string;
  eta: string;
  priceCents: number;
}

const AU_STATES = ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"] as const;

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

function StripePaymentForm({
  orderNumber,
  totalCents,
  onSuccess,
}: {
  orderNumber: string;
  totalCents: number;
  onSuccess: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setErrorMsg(null);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/order/${encodeURIComponent(orderNumber)}`,
      },
      redirect: "if_required",
    });

    if (error) {
      setErrorMsg(error.message || "Payment failed. Please check your details.");
      setSubmitting(false);
    } else {
      onSuccess();
    }
  };

  return (
    <form onSubmit={handleConfirm} className="space-y-4">
      <PaymentElement />
      {errorMsg && (
        <p className="text-xs font-semibold text-[#C85A32]">{errorMsg}</p>
      )}
      <button
        type="submit"
        disabled={!stripe || submitting}
        className="w-full py-4 rounded-full bg-[#C85A32] hover:bg-[#B04A25] disabled:opacity-50 text-white font-bold text-base shadow-lg flex items-center justify-center gap-2 cursor-pointer"
      >
        <Lock className="w-4 h-4" />
        {submitting
          ? "Processing AUD Payment..."
          : `Pay ${formatAudCents(totalCents)} Now`}
      </button>
    </form>
  );
}

const emptySubscribe = () => () => {};

function getPreferredMethodSnapshot(): string | null {
  try {
    return new URLSearchParams(window.location.search).get("method");
  } catch {
    return null;
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const {
    items,
    email,
    setEmail,
    quizKitDiscountApplied,
    clearCart,
  } = useCartStore();

  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [fullName, setFullName] = useState("");
  const [street, setStreet] = useState("");
  const [suburb, setSuburb] = useState("");
  const [stateCode, setStateCode] = useState<string>("NSW");
  const [postcode, setPostcode] = useState("2000");
  const [selectedRateId, setSelectedRateId] = useState<"standard" | "express">(
    "standard"
  );

  const [rates, setRates] = useState<ShippingRate[]>([
    {
      id: "standard",
      label: "AusPost Carbon-Neutral Standard",
      eta: "2–4 business days",
      priceCents: 0,
    },
    {
      id: "express",
      label: "AusPost Express Post (Same-Day Cutoff)",
      eta: "1–2 business days",
      priceCents: 1495,
    },
  ]);
  const [originLabel, setOriginLabel] = useState("Thornleigh NSW 2120");
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [creatingIntent, setCreatingIntent] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const preferredMethod = useSyncExternalStore(
    emptySubscribe,
    getPreferredMethodSnapshot,
    () => null
  );

  const summary = useMemo(
    () => computeCartSummary(items, quizKitDiscountApplied),
    [items, quizKitDiscountApplied]
  );

  useEffect(() => {
    const controller = new AbortController();
    const weightG = Math.max(250, summary.totalQuantity * 240);
    fetch(
      `/api/shipping/rates?postcode=${encodeURIComponent(postcode)}&state=${encodeURIComponent(stateCode)}&weight_g=${weightG}&subtotal_cents=${summary.netSubtotalCents}&has_sub=${summary.hasSubscription}`,
      { signal: controller.signal }
    )
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.rates)) setRates(data.rates);
        if (data.originLabel) setOriginLabel(data.originLabel);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [postcode, stateCode, summary.totalQuantity, summary.netSubtotalCents, summary.hasSubscription]);

  const activeRate =
    rates.find((r) => r.id === selectedRateId) || rates[0];
  const shippingCents = activeRate?.priceCents ?? 0;
  const totalCents = summary.netSubtotalCents + shippingCents;
  const gstCents = calculateGstFromInclusiveCents(totalCents);
  const abnInvoice = totalCents >= ABN_TAX_INVOICE_THRESHOLD_CENTS;

  const persistLocalOrderSnapshot = (finalOrderNumber: string) => {
    try {
      const record = {
        orderNumber: finalOrderNumber,
        email: email || "aussie-shopper@example.com.au",
        fullName: fullName || "Australian Household",
        shippingAddress: { street, suburb, state: stateCode, postcode },
        originLabel,
        shippingMethod: activeRate?.label || "AusPost Standard",
        subtotalCents: summary.netSubtotalCents,
        discountCents: summary.totalDiscountCents,
        shippingCents,
        gstCents,
        totalCents,
        plasticItemsReplaced: summary.plasticItemsReplacedTotal,
        items: items.map((i) => ({
          name: i.name,
          variantTitle: i.variantTitle,
          quantity: i.quantity,
          unitPriceCents: i.unitPriceCents,
          imageUrl: i.imageUrl,
        })),
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem(
        `mhe-order-${finalOrderNumber}`,
        JSON.stringify(record)
      );
      localStorage.setItem("mhe-last-order-number", finalOrderNumber);
    } catch {
      // ignore storage errors
    }
  };

  const handleInitializePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    setCreatingIntent(true);
    setCheckoutError(null);

    try {
      const res = await fetch("/api/checkout/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          shippingMethod: selectedRateId,
          quizKitDiscountApplied,
          shippingAddress: {
            line1: street,
            suburb,
            state: stateCode,
            postcode,
          },
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
            purchaseType: i.purchaseType,
            intervalWeeks: i.intervalWeeks,
            bundleGroupId: i.bundleGroupId,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to initialize payment.");
      }

      const nextOrderNum = data.orderNumber as string;
      setOrderNumber(nextOrderNum);
      persistLocalOrderSnapshot(nextOrderNum);

      if (data.mode === "stripe_live" && data.clientSecret && stripePromise) {
        setClientSecret(data.clientSecret);
      } else {
        // Local test-mode completion when Stripe keys are not yet provisioned
        clearCart();
        router.push(`/order/${encodeURIComponent(nextOrderNum)}`);
      }
    } catch (err) {
      setCheckoutError((err as Error).message);
    } finally {
      setCreatingIntent(false);
    }
  };

  if (!mounted) {
    return (
      <main className="min-h-screen bg-[#F9F8F4]">
        <Navbar invert={true} permanentInvert={true} />
        <div className="pt-40 text-center text-sm font-semibold">
          Loading Australian checkout...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col bg-[#F9F8F4]">
      <Navbar invert={true} permanentInvert={true} />

      <div className="flex-grow pt-32 sm:pt-36 pb-24 px-5 md:px-10 lg:px-16 max-w-6xl mx-auto w-full space-y-8">
        <div className="flex items-center justify-between">
          <Link
            href="/products/shop?path=personal"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1C3A2F]/75 hover:text-[#C85A32]"
          >
            <ArrowLeft className="w-4 h-4" />
            Continue Shopping
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F]">
            <Lock className="w-3.5 h-3.5" />
            256-Bit Encrypted AU Checkout
          </span>
        </div>

        {items.length === 0 ? (
          <div className="p-12 rounded-3xl bg-white border border-[#1C3A2F]/10 text-center space-y-4">
            <h1 className="text-2xl font-extrabold">Your Swap Bag is empty</h1>
            <p className="text-sm text-[#1C3A2F]/70">
              Add sustainable swaps or build a discounted kit before checking out.
            </p>
            <Link
              href="/products/shop?path=personal"
              className="inline-block px-7 py-3.5 rounded-full bg-[#C85A32] text-white font-bold text-sm"
            >
              Browse Essentials
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: One-Page Details & Payment */}
            <div className="lg:col-span-7 space-y-6">
              <form
                onSubmit={handleInitializePayment}
                className="p-6 sm:p-8 rounded-3xl bg-white border border-[#1C3A2F]/10 space-y-6 shadow-xs"
              >
                <div>
                  <h1 className="text-2xl font-extrabold text-[#1C3A2F]">
                    One-Page Checkout
                  </h1>
                  <p className="text-xs text-[#1C3A2F]/65 mt-1">
                    Express wallets, Afterpay, Zip &amp; Cards in AUD (incl. 10% GST).
                  </p>
                  {preferredMethod && (
                    <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-xs font-bold">
                      {preferredMethod === "afterpay"
                        ? "Afterpay 4x Interest-Free Selected"
                        : "Apple Pay / Google Pay Express Selected"}
                    </div>
                  )}
                </div>

                {/* Contact Email */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/70 block">
                    1. Email for Tracking &amp; GST Tax Invoice
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com.au"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#F9F8F4] border border-[#1C3A2F]/15 text-sm outline-none focus:border-[#1C3A2F]"
                  />
                </div>

                {/* Australian Shipping Address */}
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/70 block">
                    2. Australian Delivery Address
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#F9F8F4] border border-[#1C3A2F]/15 text-sm outline-none focus:border-[#1C3A2F]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Street Address (e.g. 42 King Street)"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#F9F8F4] border border-[#1C3A2F]/15 text-sm outline-none focus:border-[#1C3A2F]"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Suburb (e.g. Newtown)"
                      value={suburb}
                      onChange={(e) => setSuburb(e.target.value)}
                      className="px-4 py-3 rounded-2xl bg-[#F9F8F4] border border-[#1C3A2F]/15 text-sm outline-none focus:border-[#1C3A2F]"
                    />
                    <select
                      value={stateCode}
                      onChange={(e) => setStateCode(e.target.value)}
                      className="px-4 py-3 rounded-2xl bg-[#F9F8F4] border border-[#1C3A2F]/15 text-sm font-semibold outline-none focus:border-[#1C3A2F]"
                    >
                      {AU_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      pattern="\d{4}"
                      maxLength={4}
                      placeholder="Postcode (e.g. 2042)"
                      value={postcode}
                      onChange={(e) => setPostcode(e.target.value)}
                      className="px-4 py-3 rounded-2xl bg-[#F9F8F4] border border-[#1C3A2F]/15 text-sm tabular-nums outline-none focus:border-[#1C3A2F]"
                    />
                  </div>
                </div>

                {/* Live AusPost Shipping Options */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/70">
                      3. Australia Post Delivery
                    </label>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1C3A2F] bg-[#E4EFE9] px-2.5 py-0.5 rounded-full">
                      <MapPin className="w-3 h-3" />
                      Dispatch Hub: {originLabel}
                    </span>
                  </div>

                  <div className="grid gap-2.5">
                    {rates.map((rate) => {
                      const active = rate.id === selectedRateId;
                      return (
                        <button
                          key={rate.id}
                          type="button"
                          onClick={() => setSelectedRateId(rate.id)}
                          className={`p-4 rounded-2xl border-2 text-left flex items-center justify-between transition-all cursor-pointer ${
                            active
                              ? "border-[#1C3A2F] bg-[#E4EFE9]/45"
                              : "border-[#1C3A2F]/12 bg-[#F9F8F4]"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Truck className="w-4 h-4 text-[#C85A32]" />
                            <div>
                              <p className="text-sm font-bold">{rate.label}</p>
                              <p className="text-xs text-[#1C3A2F]/65">
                                Estimated arrival: {rate.eta}
                              </p>
                            </div>
                          </div>
                          <span className="text-sm font-extrabold tabular-nums">
                            {rate.priceCents === 0
                              ? "FREE"
                              : formatAudCents(rate.priceCents)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {checkoutError && (
                  <p className="text-xs font-semibold text-[#C85A32]">
                    {checkoutError}
                  </p>
                )}

                {!clientSecret && (
                  <div className="space-y-3 pt-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#1C3A2F]/70">
                      <CreditCard className="w-4 h-4" />
                      <span>
                        Supports Visa, Mastercard, Amex, Apple Pay, Google Pay,{" "}
                        <strong>Afterpay</strong> (4x{" "}
                        <span className="tabular-nums">
                          {formatAfterpayInstalment(totalCents)}
                        </span>
                        ) &amp; Zip.
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={creatingIntent}
                      className="w-full py-4 rounded-full bg-[#C85A32] hover:bg-[#B04A25] disabled:opacity-60 text-white font-bold text-base shadow-lg transition-colors cursor-pointer"
                    >
                      {creatingIntent
                        ? "Preparing Secure Checkout..."
                        : stripePromise
                          ? `Continue to Payment — ${formatAudCents(totalCents)}`
                          : `Complete Order (Test Mode) — ${formatAudCents(totalCents)}`}
                    </button>
                  </div>
                )}
              </form>

              {clientSecret && stripePromise && orderNumber && (
                <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#1C3A2F]/12 shadow-sm space-y-4">
                  <h2 className="text-lg font-bold">
                    4. Payment Method (Stripe Australia)
                  </h2>
                  <Elements
                    stripe={stripePromise}
                    options={{ clientSecret, appearance: { theme: "stripe" } }}
                  >
                    <StripePaymentForm
                      orderNumber={orderNumber}
                      totalCents={totalCents}
                      onSuccess={() => {
                        clearCart();
                        router.push(
                          `/order/${encodeURIComponent(orderNumber)}`
                        );
                      }}
                    />
                  </Elements>
                </div>
              )}
            </div>

            {/* Right: Order & GST Summary */}
            <div className="lg:col-span-5 lg:sticky lg:top-32 p-6 sm:p-7 rounded-3xl bg-white border border-[#1C3A2F]/10 space-y-5 shadow-xs">
              <h2 className="text-lg font-extrabold text-[#1C3A2F]">
                Order Summary
              </h2>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {items.map((item) => {
                  const raw = item.unitPriceCents * item.quantity;
                  const net =
                    item.purchaseType === "subscription"
                      ? Math.round(raw * (1 - item.subDiscountPct / 100))
                      : raw;
                  return (
                    <div key={item.key} className="flex items-center gap-3">
                      <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-[#F9F8F4] shrink-0">
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="56px"
                          loading="lazy"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold truncate">{item.name}</p>
                        <p className="text-[11px] text-[#1C3A2F]/65">
                          {item.quantity}x • {item.variantTitle}
                          {item.purchaseType === "subscription"
                            ? ` • Every ${item.intervalWeeks || 8}w`
                            : ""}
                        </p>
                      </div>
                      <span className="text-xs font-bold tabular-nums">
                        {formatAudCents(net)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#1C3A2F]/10 space-y-2 text-sm tabular-nums">
                <div className="flex justify-between text-[#1C3A2F]/75">
                  <span>Subtotal</span>
                  <span>{formatAudCents(summary.rawSubtotalCents)}</span>
                </div>
                {summary.totalDiscountCents > 0 && (
                  <div className="flex justify-between text-emerald-800 font-semibold">
                    <span>Bundle / Sub Savings</span>
                    <span>-{formatAudCents(summary.totalDiscountCents)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#1C3A2F]/75">
                  <span>AusPost Shipping</span>
                  <span>
                    {shippingCents === 0
                      ? "FREE"
                      : formatAudCents(shippingCents)}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-extrabold text-[#1C3A2F] pt-2 border-t border-[#1C3A2F]/10">
                  <span>Total (AUD)</span>
                  <span>{formatAudCents(totalCents)}</span>
                </div>
                <div className="flex justify-between text-xs text-[#1C3A2F]/65">
                  <span>Includes 10% GST</span>
                  <span>{formatAudCents(gstCents)}</span>
                </div>
              </div>

              {abnInvoice && (
                <div className="p-3 rounded-2xl bg-[#E4EFE9]/75 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
                  <span>
                    ATO Tax Invoice with ABN automatically issued on confirmation (total ≥ A$82.50).
                  </span>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-[#F9F8F4] text-xs flex items-center gap-2 text-[#1C3A2F]/80">
                <ShieldCheck className="w-4 h-4 text-[#1C3A2F] shrink-0" />
                <span>30-Day Love-It Guarantee — Free Australian Returns</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
