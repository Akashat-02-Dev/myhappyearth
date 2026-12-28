// src/components/cart/CartDrawer.tsx
"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Plus,
  Minus,
  Trash2,
  Leaf,
  Truck,
  Gift,
  CheckCircle2,
  Sparkles,
  Lock,
  RefreshCw,
} from "lucide-react";
import {
  useCartStore,
  computeCartSummary,
  type AddCartItemPayload,
} from "@/store/useCartStore";
import {
  FREE_GIFT_THRESHOLD_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  formatAudCents,
} from "@/lib/stripe";

const IMPULSE_UPSELLS: AddCartItemPayload[] = [
  {
    productId: "prod-compostable-loofah-3pk",
    slug: "natural-loofah-dish-sponge-3-pack",
    variantId: "var-loofah-3pk",
    variantTitle: "3-Pack — Natural Loofah",
    name: "Natural Loofah Dish Sponge (3-Pack)",
    imageUrl:
      "https://images.unsplash.com/photo-1556910110-a5a63dfd393c?q=80&w=400&auto=format&fit=crop",
    unitPriceCents: 1200,
    subDiscountPct: 15,
    plasticItemsReplacedEst: 18,
  },
  {
    productId: "prod-compostable-bin-liners",
    slug: "home-compostable-kitchen-caddy-liners-50pk",
    variantId: "var-liners-8l-50",
    variantTitle: "8L Caddy — 50 Bags",
    name: "AS 5810 Compostable Caddy Liners (50pk)",
    imageUrl:
      "https://images.unsplash.com/photo-1605281317010-fe5ffe798166?q=80&w=400&auto=format&fit=crop",
    unitPriceCents: 1495,
    subDiscountPct: 15,
    plasticItemsReplacedEst: 50,
  },
  {
    productId: "prod-bamboo-toothbrush-4pk",
    slug: "charcoal-soft-bamboo-toothbrushes-4-pack",
    variantId: "var-brush-adult-4pk",
    variantTitle: "4-Pack — Adult Soft",
    name: "Soft Bamboo Toothbrushes (4-Pack)",
    imageUrl:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?q=80&w=400&auto=format&fit=crop",
    unitPriceCents: 1695,
    subDiscountPct: 15,
    plasticItemsReplacedEst: 16,
  },
];

const emptySubscribe = () => () => {};

export default function CartDrawer() {
  const {
    items,
    isCartOpen,
    closeCart,
    addItem,
    updateQuantity,
    removeItem,
    toggleItemSubscription,
    celebrationPulseCount,
    quizKitDiscountApplied,
    openQuiz,
  } = useCartStore();

  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [dismissedPulse, setDismissedPulse] = useState(0);
  const showCelebration =
    celebrationPulseCount > 0 && dismissedPulse < celebrationPulseCount;

  useEffect(() => {
    if (celebrationPulseCount > 0) {
      const t = setTimeout(
        () => setDismissedPulse(celebrationPulseCount),
        1800
      );
      return () => clearTimeout(t);
    }
  }, [celebrationPulseCount]);

  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isCartOpen]);

  if (!mounted) return null;

  const summary = computeCartSummary(items, quizKitDiscountApplied);
  const progressPct = Math.min(
    100,
    Math.round((summary.netSubtotalCents / FREE_GIFT_THRESHOLD_CENTS) * 100)
  );
  const shippingMarkerPct = Math.round(
    (FREE_SHIPPING_THRESHOLD_CENTS / FREE_GIFT_THRESHOLD_CENTS) * 100
  );

  const visibleUpsells = IMPULSE_UPSELLS.filter(
    (u) => !items.some((item) => item.variantId === u.variantId)
  ).slice(0, 2);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 bg-[#1C3A2F]/40 backdrop-blur-sm"
          />

          {/* Slide-Out Drawer */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            className="relative z-10 w-full max-w-md bg-[#F9F8F4] text-[#1C3A2F] h-full flex flex-col shadow-2xl border-l border-[#1C3A2F]/10"
            aria-label="Shopping cart"
          >
            {/* Glass Header */}
            <div className="glass-panel px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold tracking-tight">
                  Your Swap Bag
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-xs font-semibold tabular-nums">
                  {summary.totalQuantity}
                </span>
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="p-2 rounded-full hover:bg-[#1C3A2F]/10 transition-colors cursor-pointer"
                aria-label="Close cart drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Two-Tier Gamified Progress Bar */}
            <div className="px-5 py-3.5 bg-white border-b border-[#1C3A2F]/10">
              <div className="flex items-center justify-between text-xs font-medium mb-2">
                {!summary.freeShippingUnlocked ? (
                  <span className="flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-[#C85A32]" />
                    <span>
                      <strong className="tabular-nums text-[#C85A32]">
                        {formatAudCents(summary.amountToFreeShippingCents)}
                      </strong>{" "}
                      away from <strong>FREE Carbon-Neutral AusPost Shipping</strong>
                    </span>
                  </span>
                ) : !summary.freeGiftUnlocked ? (
                  <span className="flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-[#1C3A2F]" />
                    <span>
                      Free Shipping unlocked!{" "}
                      <strong className="tabular-nums text-[#C85A32]">
                        {formatAudCents(summary.amountToFreeGiftCents)}
                      </strong>{" "}
                      to a <strong>FREE Bamboo Travel Cutlery Set</strong>
                    </span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-[#1C3A2F] font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    All rewards unlocked: Free AusPost Shipping + Free Bamboo Cutlery!
                  </span>
                )}
              </div>

              <div className="relative h-2.5 w-full rounded-full bg-[#E4EFE9] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#1C3A2F] to-[#C85A32]"
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ type: "spring", stiffness: 220, damping: 28 }}
                />
                {/* A$79 Milestone Marker */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white/80"
                  style={{ left: `${shippingMarkerPct}%` }}
                  title="Free Shipping at A$79"
                />
              </div>

              <div className="flex justify-between text-[11px] text-[#1C3A2F]/65 mt-1.5 tabular-nums">
                <span>A$0</span>
                <span className={summary.freeShippingUnlocked ? "font-semibold text-[#1C3A2F]" : ""}>
                  A$79 Free Ship {summary.freeShippingUnlocked ? "✓" : ""}
                </span>
                <span className={summary.freeGiftUnlocked ? "font-semibold text-[#1C3A2F]" : ""}>
                  A$120 Free Gift {summary.freeGiftUnlocked ? "✓" : ""}
                </span>
              </div>

              {showCelebration && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="mt-2 px-3 py-1.5 rounded-lg bg-[#E4EFE9] text-[#1C3A2F] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C85A32]" />
                  Free Carbon-Neutral AusPost Shipping unlocked!
                </motion.div>
              )}
            </div>

            {/* Cart Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {items.length === 0 ? (
                <div className="py-12 text-center space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-full bg-[#E4EFE9] flex items-center justify-center">
                    <Leaf className="w-7 h-7 text-[#1C3A2F]" />
                  </div>
                  <div>
                    <p className="font-semibold text-base">Your swap bag is empty</p>
                    <p className="text-sm text-[#1C3A2F]/70 mt-1">
                      Take our 60-second quiz or build a custom 3+ item kit for up to 25% off.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2.5 max-w-xs mx-auto pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        closeCart();
                        openQuiz();
                      }}
                      className="w-full py-3 rounded-full bg-[#C85A32] hover:bg-[#B04A25] text-white font-semibold text-sm transition-colors cursor-pointer"
                    >
                      Take 60s Swap Quiz (Save 20%)
                    </button>
                    <Link
                      href="/products/shop?path=personal"
                      onClick={closeCart}
                      className="w-full py-2.5 rounded-full border border-[#1C3A2F]/20 bg-white hover:bg-[#E4EFE9]/50 text-[#1C3A2F] font-semibold text-sm transition-colors"
                    >
                      Browse Australian Essentials
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {/* Free Gift Line when unlocked */}
                  {summary.freeGiftUnlocked && (
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-[#E4EFE9]/70 border border-[#1C3A2F]/15">
                      <div className="w-12 h-12 rounded-lg bg-white flex items-center justify-center shrink-0">
                        <Gift className="w-6 h-6 text-[#C85A32]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#1C3A2F]">
                          Free Gift Unlocked
                        </p>
                        <p className="text-sm font-semibold truncate">
                          Bamboo Travel Cutlery Set
                        </p>
                      </div>
                      <span className="text-xs font-bold text-emerald-800 bg-white px-2 py-1 rounded-full">
                        FREE
                      </span>
                    </div>
                  )}

                  {/* Line Items */}
                  <div className="space-y-3">
                    {items.map((item) => {
                      const lineRaw = item.unitPriceCents * item.quantity;
                      const lineNet =
                        item.purchaseType === "subscription"
                          ? Math.round(lineRaw * (1 - item.subDiscountPct / 100))
                          : lineRaw;

                      return (
                        <div
                          key={item.key}
                          className="p-3.5 rounded-2xl bg-white border border-[#1C3A2F]/8 shadow-xs flex gap-3.5"
                        >
                          <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-[#F9F8F4] shrink-0">
                            <Image
                              src={item.imageUrl || "/products/organic-living.jpg"}
                              alt={item.name}
                              fill
                              sizes="80px"
                              loading="lazy"
                              className="object-cover"
                            />
                          </div>

                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <Link
                                  href={`/productDetails/${item.slug || item.productId}`}
                                  onClick={closeCart}
                                  className="text-sm font-semibold leading-snug hover:underline line-clamp-1"
                                >
                                  {item.name}
                                </Link>
                                <p className="text-xs text-[#1C3A2F]/65 truncate">
                                  {item.variantTitle}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeItem(item.key)}
                                className="text-[#1C3A2F]/45 hover:text-[#C85A32] p-1 transition-colors cursor-pointer"
                                aria-label={`Remove ${item.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            {/* Subscription One-Click Upgrade */}
                            <div className="mt-2">
                              <button
                                type="button"
                                onClick={() =>
                                  toggleItemSubscription(
                                    item.key,
                                    item.purchaseType === "subscription"
                                      ? "one_time"
                                      : "subscription",
                                    8
                                  )
                                }
                                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                                  item.purchaseType === "subscription"
                                    ? "bg-[#E4EFE9] text-[#1C3A2F]"
                                    : "bg-[#F9F8F4] text-[#1C3A2F]/80 hover:bg-[#E4EFE9]"
                                }`}
                              >
                                <RefreshCw className="w-3 h-3" />
                                {item.purchaseType === "subscription"
                                  ? `Auto-Refill Every ${item.intervalWeeks || 8}w (-${item.subDiscountPct}%)`
                                  : `Switch to Subscribe & Save ${item.subDiscountPct}%`}
                              </button>
                            </div>

                            <div className="flex items-center justify-between mt-2.5">
                              <div className="inline-flex items-center border border-[#1C3A2F]/15 rounded-full bg-[#F9F8F4]">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.key, item.quantity - 1)}
                                  className="px-2.5 py-1 hover:text-[#C85A32] cursor-pointer"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="px-2 text-xs font-semibold tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.key, item.quantity + 1)}
                                  className="px-2.5 py-1 hover:text-[#C85A32] cursor-pointer"
                                  aria-label="Increase quantity"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="text-right tabular-nums">
                                {lineNet < lineRaw && (
                                  <span className="text-[11px] line-through text-[#1C3A2F]/45 mr-1.5">
                                    {formatAudCents(lineRaw)}
                                  </span>
                                )}
                                <span className="text-sm font-bold">
                                  {formatAudCents(lineNet)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Personal Impact Receipt */}
                  <div className="p-3.5 rounded-2xl bg-[#E4EFE9]/75 border border-[#1C3A2F]/10 flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-white text-[#1C3A2F] shrink-0">
                      <Leaf className="w-4 h-4" />
                    </div>
                    <div className="text-xs leading-relaxed">
                      <p className="font-bold text-[#1C3A2F]">
                        Personal Impact Receipt
                      </p>
                      <p className="text-[#1C3A2F]/80 mt-0.5">
                        Estimated swap: this order replaces approximately{" "}
                        <strong className="tabular-nums">
                          {summary.plasticItemsReplacedTotal} single-use plastic items
                        </strong>{" "}
                        based on average Australian household product lifecycle use.
                      </p>
                    </div>
                  </div>
                </>
              )}

              {/* One-Click Impulse Upsells (< A$18) */}
              {visibleUpsells.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/65 mb-2.5">
                    Easy Sub-A$18 Swaps to Top Up Your Kit
                  </p>
                  <div className="space-y-2">
                    {visibleUpsells.map((upsell) => (
                      <div
                        key={upsell.variantId}
                        className="p-2.5 rounded-xl bg-white border border-[#1C3A2F]/8 flex items-center gap-3"
                      >
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-[#F9F8F4]">
                          <Image
                            src={upsell.imageUrl}
                            alt={upsell.name}
                            fill
                            sizes="48px"
                            loading="lazy"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold truncate">{upsell.name}</p>
                          <p className="text-xs text-[#1C3A2F]/70 tabular-nums">
                            {formatAudCents(upsell.unitPriceCents)} • Replaces ~
                            {upsell.plasticItemsReplacedEst} items
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => addItem(upsell, false)}
                          className="px-3 py-1.5 rounded-full bg-[#1C3A2F] hover:bg-[#C85A32] text-white text-xs font-semibold transition-colors shrink-0 cursor-pointer"
                        >
                          + Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer & Express Checkout Actions */}
            {items.length > 0 && (
              <div className="p-5 bg-white border-t border-[#1C3A2F]/10 space-y-3">
                <div className="space-y-1 text-sm">
                  {summary.totalDiscountCents > 0 && (
                    <div className="flex justify-between text-emerald-800 text-xs font-semibold tabular-nums">
                      <span>Bundle / Subscription Savings</span>
                      <span>-{formatAudCents(summary.totalDiscountCents)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-baseline">
                    <span className="font-semibold">Subtotal (incl. 10% GST)</span>
                    <span className="text-lg font-bold tabular-nums">
                      {formatAudCents(summary.netSubtotalCents)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#1C3A2F]/60">
                    Dispatched from Thornleigh NSW 2120 or Holmview QLD 4207.
                  </p>
                </div>

                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="w-full py-3.5 px-6 rounded-full bg-[#C85A32] hover:bg-[#B04A25] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-colors"
                >
                  <Lock className="w-4 h-4" />
                  Checkout — {formatAudCents(summary.netSubtotalCents)}
                </Link>

                {/* Express Wallets & BNPL quick-route */}
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/checkout?method=wallet"
                    onClick={closeCart}
                    className="py-2 rounded-full bg-black text-white text-xs font-semibold text-center hover:opacity-90 transition-opacity"
                  >
                    Apple / Google Pay
                  </Link>
                  <Link
                    href="/checkout?method=afterpay"
                    onClick={closeCart}
                    className="py-2 rounded-full bg-[#B2FCE4] text-[#1C3A2F] text-xs font-bold text-center hover:brightness-95 transition"
                  >
                    Afterpay 4x{" "}
                    <span className="tabular-nums">
                      {formatAudCents(Math.round(summary.netSubtotalCents / 4))}
                    </span>
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
