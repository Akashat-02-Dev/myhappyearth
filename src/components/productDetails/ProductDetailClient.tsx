// src/components/productDetails/ProductDetailClient.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Star,
  Sparkles,
  Leaf,
  MapPin,
} from "lucide-react";
import type {
  ProductRecord,
  PurchaseType,
  ReviewRecord,
  SubscriptionIntervalWeeks,
} from "@/types/commerce";
import { useCartStore } from "@/store/useCartStore";
import { formatAfterpayInstalment, formatAudCents } from "@/lib/stripe";
import DispatchCountdown from "@/components/productDetails/DispatchCountdown";
import SustainableProof from "@/components/productDetails/SustainableProof";

interface ProductDetailClientProps {
  product: ProductRecord;
  initialReviews: ReviewRecord[];
}

export default function ProductDetailClient({
  product,
  initialReviews,
}: ProductDetailClientProps) {
  const addItem = useCartStore((s) => s.addItem);
  const defaultVar =
    product.variants.find((v) => v.isDefault) || product.variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState(
    defaultVar?.id || ""
  );
  const [activeImage, setActiveImage] = useState(
    product.imageUrls[0] || defaultVar?.imageUrl || "/products/organic-living.jpg"
  );
  const [quantity, setQuantity] = useState(1);
  const [purchaseType, setPurchaseType] = useState<PurchaseType>(
    product.isSubscribable ? "subscription" : "one_time"
  );
  const [intervalWeeks, setIntervalWeeks] =
    useState<SubscriptionIntervalWeeks>(8);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState<ReviewRecord[]>(initialReviews);
  const [revName, setRevName] = useState("");
  const [revSuburb, setRevSuburb] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revBody, setRevBody] = useState("");
  const [revSubmitted, setRevSubmitted] = useState(false);

  const mainBuyBtnRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = mainBuyBtnRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || defaultVar;

  const baseCents =
    activeVariant?.priceAudCents ?? product.basePriceAudCents;
  const effectiveUnitCents =
    purchaseType === "subscription" && product.isSubscribable
      ? Math.round(baseCents * (1 - product.subDiscountPct / 100))
      : baseCents;
  const totalPriceCents = effectiveUnitCents * quantity;

  const thumbnails = Array.from(
    new Set([
      ...(activeVariant?.imageUrl ? [activeVariant.imageUrl] : []),
      ...product.imageUrls,
      ...(product.lifestyleImageUrl ? [product.lifestyleImageUrl] : []),
    ])
  ).filter(Boolean);

  const handleAddToCart = () => {
    if (!activeVariant) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        variantId: activeVariant.id,
        variantTitle: activeVariant.title,
        name: product.name,
        imageUrl: activeVariant.imageUrl || activeImage,
        unitPriceCents: baseCents,
        quantity,
        purchaseType,
        intervalWeeks:
          purchaseType === "subscription" ? intervalWeeks : undefined,
        subDiscountPct: product.subDiscountPct,
        plasticItemsReplacedEst: product.plasticItemsReplacedEst,
      },
      true
    );

    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revSuburb.trim() || !revBody.trim()) return;

    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: product.id,
        authorName: revName,
        suburbState: revSuburb,
        rating: revRating,
        body: revBody,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.review) {
        setReviews((prev) => [data.review, ...prev]);
      }
      setRevName("");
      setRevSuburb("");
      setRevBody("");
      setRevSubmitted(true);
    }
  };

  return (
    <div className="pt-32 sm:pt-36 pb-24 px-5 md:px-10 lg:px-16 max-w-7xl mx-auto w-full space-y-16">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/products/shop?path=personal"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1C3A2F]/75 hover:text-[#C85A32] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sustainable Swaps
        </Link>

        {product.channel !== "personal" && (
          <Link
            href={`/enquiry?product=${encodeURIComponent(product.name)}&type=Business`}
            className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-[#E4EFE9] text-[#1C3A2F] hover:bg-[#1C3A2F] hover:text-white transition-colors"
          >
            Need Commercial / Bulk Pricing? →
          </Link>
        )}
      </div>

      {/* Main 2-Column Product Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-32">
          <div className="relative aspect-square w-full rounded-3xl overflow-hidden bg-white border border-[#1C3A2F]/10 shadow-sm">
            <Image
              src={activeImage}
              alt={product.name}
              fill
              preload
              fetchPriority="high"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              onError={() => setActiveImage("/products/organic-living.jpg")}
            />
            {product.badge && (
              <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-[#F9F8F4]/95 backdrop-blur-md text-xs font-bold text-[#1C3A2F] shadow-xs">
                {product.badge}
              </span>
            )}
          </div>

          {thumbnails.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {thumbnails.map((thumb, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(thumb)}
                  className={`relative w-20 h-20 rounded-2xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                    activeImage === thumb
                      ? "border-[#C85A32] scale-[1.03]"
                      : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={thumb}
                    alt={`${product.name} view ${idx + 1}`}
                    fill
                    sizes="80px"
                    loading="lazy"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Before / After Plastic Swap Card */}
          <div className="rounded-3xl bg-[#E4EFE9]/65 border border-[#1C3A2F]/10 p-5 flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-white text-[#1C3A2F] shrink-0">
              <Leaf className="w-6 h-6" />
            </div>
            <div className="text-xs sm:text-sm">
              <p className="font-bold text-[#1C3A2F]">
                Before &amp; After Swap Impact
              </p>
              <p className="text-[#1C3A2F]/80 mt-0.5">
                Swapping to {product.name} replaces an estimated{" "}
                <strong className="tabular-nums">
                  {product.plasticItemsReplacedEst * quantity} single-use plastic items
                </strong>{" "}
                with renewable, verified materials.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Conversion Stack */}
        <div className="lg:col-span-6 space-y-6">
          {/* Header & Price */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1C3A2F] bg-white px-3 py-1 rounded-full border border-[#1C3A2F]/10 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#C85A32] text-[#C85A32]" />
                {product.avgRating.toFixed(1)} ({product.reviewCount} verified Aussie reviews)
              </span>
              {product.roomTags.map((room) => (
                <span
                  key={room}
                  className="text-xs font-semibold px-3 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F]"
                >
                  {room}
                </span>
              ))}
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1C3A2F] leading-tight">
              {product.name}
            </h1>
            {product.subtitle && (
              <p className="text-base text-[#1C3A2F]/75">{product.subtitle}</p>
            )}

            {/* GST-Inclusive AUD Price & Afterpay */}
            <div className="pt-1 space-y-1.5">
              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-3xl font-extrabold text-[#1C3A2F]">
                  {formatAudCents(effectiveUnitCents)}
                </span>
                {(purchaseType === "subscription" || product.compareAtPriceCents) && (
                  <span className="text-base line-through text-[#1C3A2F]/45">
                    {formatAudCents(
                      purchaseType === "subscription"
                        ? baseCents
                        : product.compareAtPriceCents || baseCents
                    )}
                  </span>
                )}
                <span className="text-xs font-semibold text-[#1C3A2F]/65">
                  AUD incl. 10% GST
                </span>
              </div>

              <p className="text-xs font-medium text-[#1C3A2F]/80 flex items-center gap-2 flex-wrap">
                <span>
                  or 4 interest-free payments of{" "}
                  <strong className="tabular-nums">
                    {formatAfterpayInstalment(totalPriceCents)}
                  </strong>{" "}
                  with
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#B2FCE4] text-[#1C3A2F] font-extrabold text-[11px]">
                  afterpay
                </span>
              </p>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#1C3A2F]/85 leading-relaxed">
            {product.descriptionMd}
          </p>

          {/* Variant Selector */}
          {product.variants.length > 0 && (
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/70 block">
                Select Pack / Option
              </label>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const active = variant.id === activeVariant?.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        if (variant.imageUrl) setActiveImage(variant.imageUrl);
                      }}
                      className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                        active
                          ? "bg-[#1C3A2F] text-white border-[#1C3A2F] shadow-xs"
                          : "bg-white text-[#1C3A2F] border-[#1C3A2F]/15 hover:border-[#1C3A2F]"
                      }`}
                    >
                      {variant.title} —{" "}
                      <span className="tabular-nums">
                        {formatAudCents(variant.priceAudCents)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Default-Selected Subscribe & Save vs One-Time Toggle */}
          {product.isSubscribable && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setPurchaseType("subscription")}
                className={`w-full p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  purchaseType === "subscription"
                    ? "bg-[#E4EFE9]/60 border-[#1C3A2F]"
                    : "bg-white border-[#1C3A2F]/12 hover:border-[#1C3A2F]/30"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        purchaseType === "subscription"
                          ? "border-[#C85A32]"
                          : "border-[#1C3A2F]/35"
                      }`}
                    >
                      {purchaseType === "subscription" && (
                        <span className="w-2 h-2 rounded-full bg-[#C85A32]" />
                      )}
                    </span>
                    <span className="font-bold text-sm text-[#1C3A2F] flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 text-[#C85A32]" />
                      Subscribe &amp; Save {product.subDiscountPct}% + Free Shipping
                    </span>
                  </div>
                  <span className="font-extrabold text-sm tabular-nums text-[#1C3A2F]">
                    {formatAudCents(
                      Math.round(baseCents * (1 - product.subDiscountPct / 100))
                    )}
                  </span>
                </div>

                {purchaseType === "subscription" && (
                  <div className="mt-3 pl-6 space-y-2">
                    <p className="text-xs text-[#1C3A2F]/75">
                      Pause, skip, or cancel anytime in 1 click from your Aussie portal.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {([4, 8, 12] as SubscriptionIntervalWeeks[]).map((wk) => (
                        <span
                          key={wk}
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setIntervalWeeks(wk);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.stopPropagation();
                              setIntervalWeeks(wk);
                            }
                          }}
                          className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                            intervalWeeks === wk
                              ? "bg-[#1C3A2F] text-white border-[#1C3A2F]"
                              : "bg-white text-[#1C3A2F] border-[#1C3A2F]/15"
                          }`}
                        >
                          Every {wk} weeks {wk === 8 ? "(Recommended)" : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </button>

              <button
                type="button"
                onClick={() => setPurchaseType("one_time")}
                className={`w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between transition-all cursor-pointer ${
                  purchaseType === "one_time"
                    ? "bg-white border-[#1C3A2F]"
                    : "bg-white/70 border-[#1C3A2F]/12 hover:border-[#1C3A2F]/30"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      purchaseType === "one_time"
                        ? "border-[#C85A32]"
                        : "border-[#1C3A2F]/35"
                    }`}
                  >
                    {purchaseType === "one_time" && (
                      <span className="w-2 h-2 rounded-full bg-[#C85A32]" />
                    )}
                  </span>
                  <span className="font-bold text-sm text-[#1C3A2F]">
                    One-Time Purchase
                  </span>
                </div>
                <span className="font-bold text-sm tabular-nums text-[#1C3A2F]">
                  {formatAudCents(baseCents)}
                </span>
              </button>
            </div>
          )}

          {/* Quantity + Main Terracotta Add to Cart */}
          <div ref={mainBuyBtnRef} className="flex items-center gap-3 pt-1">
            <div className="inline-flex items-center border border-[#1C3A2F]/15 rounded-full bg-white h-14 px-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2.5 hover:text-[#C85A32] cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center font-bold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="p-2.5 hover:text-[#C85A32] cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleAddToCart}
              className={`flex-1 h-14 rounded-full font-bold text-base shadow-lg flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                addedFeedback
                  ? "bg-emerald-700 text-white"
                  : "bg-[#C85A32] hover:bg-[#B04A25] text-white"
              }`}
            >
              {addedFeedback ? (
                <>
                  <Check className="w-5 h-5" />
                  Added to Swap Bag ✓
                </>
              ) : (
                <>
                  Add to Swap Bag —{" "}
                  <span className="tabular-nums">
                    {formatAudCents(totalPriceCents)}
                  </span>
                </>
              )}
            </motion.button>
          </div>

          {/* Live Warehouse Cutoff Countdown */}
          {activeVariant && (
            <DispatchCountdown
              stockSydney={activeVariant.stockSydney}
              stockBrisbane={activeVariant.stockBrisbane}
              lowStockThreshold={activeVariant.lowStockThreshold}
            />
          )}

          {/* Risk Reversal & Bundle Nudge */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-white border border-[#1C3A2F]/10 flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#1C3A2F] shrink-0" />
              <span className="font-semibold">
                30-Day Love-It Guarantee — Free Australian Returns
              </span>
            </div>
            <Link
              href="/products/bundle"
              className="p-3.5 rounded-2xl bg-[#E4EFE9]/60 border border-[#1C3A2F]/10 flex items-center gap-2.5 hover:bg-[#E4EFE9] transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#C85A32] shrink-0" />
              <span className="font-semibold">
                Bundle 3+ items &amp; save up to 25% →
              </span>
            </Link>
          </div>

          {/* ACCC-Compliant SustainableProof */}
          <SustainableProof
            certifications={product.ecoCertifications}
            materialBreakdown={product.materialBreakdown}
            plasticItemsReplacedEst={product.plasticItemsReplacedEst}
          />
        </div>
      </div>

      {/* Verified Australian Household Reviews */}
      <section className="pt-8 border-t border-[#1C3A2F]/10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[#1C3A2F]">
              Verified Australian Reviews
            </h2>
            <p className="text-sm text-[#1C3A2F]/70 mt-1">
              Real feedback from homes across NSW, VIC, QLD, WA &amp; SA.
            </p>
          </div>

          {reviews.length === 0 ? (
            <div className="p-6 rounded-3xl bg-white border border-[#1C3A2F]/8 text-sm text-[#1C3A2F]/70">
              Be the first Australian household to leave a verified review for {product.name}.
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-5 rounded-3xl bg-white border border-[#1C3A2F]/8 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-[#C85A32]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <span className="text-xs font-semibold text-emerald-800 bg-[#E4EFE9] px-2.5 py-0.5 rounded-full">
                      Verified Buyer
                    </span>
                  </div>
                  <p className="text-sm text-[#1C3A2F]/90 leading-relaxed">
                    &ldquo;{rev.body}&rdquo;
                  </p>
                  <div className="text-xs text-[#1C3A2F]/65 flex items-center gap-2 pt-1">
                    <strong className="text-[#1C3A2F]">{rev.authorName}</strong>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#C85A32]" />
                      {rev.suburbState}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Review Submission Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleReviewSubmit}
            className="p-6 rounded-3xl bg-white border border-[#1C3A2F]/10 space-y-4 shadow-xs"
          >
            <h3 className="text-lg font-bold text-[#1C3A2F]">
              Share Your Household Experience
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Your name (e.g. Mia S.)"
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                className="px-4 py-2.5 rounded-xl bg-[#F9F8F4] border border-[#1C3A2F]/15 text-sm outline-none focus:border-[#1C3A2F]"
              />
              <input
                type="text"
                required
                placeholder="Suburb, State (e.g. Marrickville, NSW)"
                value={revSuburb}
                onChange={(e) => setRevSuburb(e.target.value)}
                className="px-4 py-2.5 rounded-xl bg-[#F9F8F4] border border-[#1C3A2F]/15 text-sm outline-none focus:border-[#1C3A2F]"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#1C3A2F]/70">
                Rating:
              </span>
              {[1, 2, 3, 4, 5].map((starVal) => (
                <button
                  key={starVal}
                  type="button"
                  onClick={() => setRevRating(starVal)}
                  className="cursor-pointer"
                  aria-label={`Rate ${starVal} stars`}
                >
                  <Star
                    className={`w-5 h-5 ${
                      starVal <= revRating
                        ? "fill-[#C85A32] text-[#C85A32]"
                        : "text-[#1C3A2F]/25"
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              required
              rows={3}
              placeholder="How did this swap perform in your kitchen or home?"
              value={revBody}
              onChange={(e) => setRevBody(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#F9F8F4] border border-[#1C3A2F]/15 text-sm outline-none focus:border-[#1C3A2F]"
            />

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#1C3A2F] hover:bg-[#C85A32] text-white font-bold text-sm transition-colors cursor-pointer"
            >
              Submit Review
            </button>

            {revSubmitted && (
              <p className="text-xs font-semibold text-emerald-800">
                Thanks! Your review has been logged for verified buyer moderation.
              </p>
            )}
          </form>
        </div>
      </section>

      {/* Sticky Mobile Buy Bar */}
      <AnimatePresence>
        {showStickyBar && (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="fixed bottom-0 left-0 right-0 z-40 glass-panel border-t border-[#1C3A2F]/15 px-4 py-3 md:hidden shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{product.name}</p>
                <p className="text-sm font-extrabold text-[#1C3A2F] tabular-nums">
                  {formatAudCents(totalPriceCents)}{" "}
                  <span className="text-[11px] font-medium text-[#1C3A2F]/65">
                    {purchaseType === "subscription" ? "Sub & Save" : "One-time"}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddToCart}
                className="px-5 py-3 rounded-full bg-[#C85A32] hover:bg-[#B04A25] text-white text-xs font-bold shrink-0 shadow-md cursor-pointer"
              >
                {addedFeedback ? "Added ✓" : "Add to Bag"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
