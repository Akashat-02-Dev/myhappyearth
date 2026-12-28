// src/components/bundle/BundleBuilderClient.tsx
"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Plus, Minus, Sparkles, Leaf, ArrowRight } from "lucide-react";
import type { ProductRecord } from "@/types/commerce";
import { useCartStore, type AddCartItemPayload } from "@/store/useCartStore";
import { formatAudCents } from "@/lib/stripe";

export default function BundleBuilderClient({
  products,
}: {
  products: ProductRecord[];
}) {
  const addBundleOrQuizKit = useCartStore((s) => s.addBundleOrQuizKit);

  const [roomFilter, setRoomFilter] = useState<string>("All");
  const [selectedCounts, setSelectedCounts] = useState<Record<string, number>>(
    {}
  );
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const personalProducts = useMemo(
    () =>
      products.filter(
        (p) => p.channel === "personal" || p.channel === "both"
      ),
    [products]
  );

  const visibleProducts = useMemo(() => {
    if (roomFilter === "All") return personalProducts;
    return personalProducts.filter((p) =>
      p.roomTags.some((r) => r.toLowerCase() === roomFilter.toLowerCase())
    );
  }, [personalProducts, roomFilter]);

  const totalItemsCount = Object.values(selectedCounts).reduce(
    (sum, n) => sum + n,
    0
  );

  const discountPct =
    totalItemsCount >= 5 ? 25 : totalItemsCount >= 3 ? 15 : 0;

  const { rawSubtotalCents, discountedTotalCents, totalPlasticReplaced } =
    useMemo(() => {
      let raw = 0;
      let plastic = 0;
      for (const product of personalProducts) {
        const qty = selectedCounts[product.id] || 0;
        if (qty <= 0) continue;
        const defaultVar =
          product.variants.find((v) => v.isDefault) || product.variants[0];
        const unit = defaultVar?.priceAudCents ?? product.basePriceAudCents;
        raw += unit * qty;
        plastic += product.plasticItemsReplacedEst * qty;
      }
      const discounted = Math.round(raw * (1 - discountPct / 100));
      return {
        rawSubtotalCents: raw,
        discountedTotalCents: discounted,
        totalPlasticReplaced: plastic,
      };
    }, [personalProducts, selectedCounts, discountPct]);

  const updateCount = (productId: string, delta: number) => {
    setSelectedCounts((prev) => {
      const next = Math.max(0, (prev[productId] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  const handleAddBundle = () => {
    const payloads: AddCartItemPayload[] = [];
    for (const product of personalProducts) {
      const qty = selectedCounts[product.id] || 0;
      if (qty <= 0) continue;
      const defaultVar =
        product.variants.find((v) => v.isDefault) || product.variants[0];
      if (!defaultVar) continue;
      payloads.push({
        productId: product.id,
        slug: product.slug,
        variantId: defaultVar.id,
        variantTitle: defaultVar.title,
        name: product.name,
        imageUrl: defaultVar.imageUrl || product.imageUrls[0],
        unitPriceCents: defaultVar.priceAudCents,
        quantity: qty,
        purchaseType: "one_time",
        subDiscountPct: product.subDiscountPct,
        plasticItemsReplacedEst: product.plasticItemsReplacedEst,
      });
    }
    if (payloads.length > 0) {
      addBundleOrQuizKit(payloads, { isQuizKit: false, openDrawer: true });
    }
  };

  return (
    <div className="pt-36 pb-24 px-5 md:px-10 lg:px-16 max-w-7xl mx-auto w-full space-y-10">
      {/* 3-Step Visual Header */}
      <div className="rounded-3xl bg-[#1C3A2F] text-[#F9F8F4] p-7 md:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-lg">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#E4EFE9] text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Build Your Starter Swap Kit
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold leading-tight">
            Pick 3 items for 15% off.{" "}
            <span className="font-serif italic font-normal text-[#E4EFE9]">
              Pick 5+ for 25% off.
            </span>
          </h1>
          <p className="text-sm md:text-base text-[#F9F8F4]/85">
            Mix and match kitchen, bathroom, and on-the-go essentials. Automatically unlocks free carbon-neutral AusPost shipping at A$79.
          </p>
        </div>

        {/* 3-Step Indicator Pills */}
        <div className="grid grid-cols-3 gap-2.5 text-center text-xs shrink-0">
          {[
            { step: "1. Pick Room", active: true },
            {
              step: "2. 3+ Items (-15%)",
              active: totalItemsCount >= 3,
            },
            {
              step: "3. 5+ Items (-25%)",
              active: totalItemsCount >= 5,
            },
          ].map((s) => (
            <div
              key={s.step}
              className={`px-3.5 py-3 rounded-2xl border font-bold ${
                s.active
                  ? "bg-[#C85A32] border-[#C85A32] text-white"
                  : "bg-white/10 border-white/15 text-white/80"
              }`}
            >
              {s.step}
            </div>
          ))}
        </div>
      </div>

      {/* Room Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {["All", "Kitchen", "Bathroom", "On-the-Go"].map((room) => (
            <button
              key={room}
              type="button"
              onClick={() => setRoomFilter(room)}
              className={`px-5 py-2.5 rounded-full text-sm font-bold transition-colors cursor-pointer ${
                roomFilter === room
                  ? "bg-[#1C3A2F] text-white"
                  : "bg-white border border-[#1C3A2F]/12 text-[#1C3A2F] hover:bg-[#E4EFE9]"
              }`}
            >
              {room}
            </button>
          ))}
        </div>

        <Link
          href="/products/shop?path=personal"
          className="text-sm font-bold text-[#C85A32] hover:underline inline-flex items-center gap-1"
        >
          Browse individual items <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Grid + Sticky Bundle Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {visibleProducts.map((product, idx) => {
            const qty = selectedCounts[product.id] || 0;
            const defaultVar =
              product.variants.find((v) => v.isDefault) || product.variants[0];
            const priceCents =
              defaultVar?.priceAudCents ?? product.basePriceAudCents;

            return (
              <div
                key={product.id}
                className={`rounded-3xl bg-white border-2 transition-all overflow-hidden flex flex-col ${
                  qty > 0
                    ? "border-[#C85A32] shadow-md"
                    : "border-[#1C3A2F]/8 shadow-xs"
                }`}
              >
                <div className="relative h-48 bg-[#F9F8F4]">
                  <Image
                    src={
                      brokenImages[product.id]
                        ? "/products/organic-living.jpg"
                        : product.imageUrls[0] || "/products/organic-living.jpg"
                    }
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    loading={idx < 4 ? "eager" : "lazy"}
                    fetchPriority={idx < 4 ? "high" : "auto"}
                    className="object-cover"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [product.id]: true }))
                    }
                  />
                  {qty > 0 && (
                    <span className="absolute top-3 right-3 w-7 h-7 rounded-full bg-[#C85A32] text-white text-xs font-extrabold flex items-center justify-center shadow">
                      {qty}
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#1C3A2F]/65 mb-1">
                      <span className="font-semibold">
                        {product.roomTags[0] || "Home"}
                      </span>
                      <span className="tabular-nums">
                        Replaces ~{product.plasticItemsReplacedEst} items
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-[#1C3A2F]">
                      {product.name}
                    </h3>
                    <p className="text-xs text-[#1C3A2F]/70 mt-1 line-clamp-2">
                      {product.subtitle || product.descriptionMd}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#1C3A2F]/8">
                    <span className="font-extrabold text-base tabular-nums">
                      {formatAudCents(priceCents)}
                    </span>

                    {qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => updateCount(product.id, 1)}
                        className="px-4 py-2 rounded-full bg-[#1C3A2F] hover:bg-[#C85A32] text-white text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add to Kit
                      </button>
                    ) : (
                      <div className="inline-flex items-center border border-[#C85A32] rounded-full bg-[#F9F8F4]">
                        <button
                          type="button"
                          onClick={() => updateCount(product.id, -1)}
                          className="p-2 hover:text-[#C85A32] cursor-pointer"
                          aria-label="Decrease kit quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCount(product.id, 1)}
                          className="p-2 hover:text-[#C85A32] cursor-pointer"
                          aria-label="Increase kit quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky Bundle Builder Summary */}
        <div className="lg:col-span-4 lg:sticky lg:top-36 rounded-3xl bg-white border border-[#1C3A2F]/12 p-6 space-y-5 shadow-sm">
          <div>
            <h2 className="text-xl font-extrabold text-[#1C3A2F]">
              Your Custom Kit
            </h2>
            <p className="text-xs text-[#1C3A2F]/70 mt-1">
              {totalItemsCount < 3
                ? `Add ${3 - totalItemsCount} more item${3 - totalItemsCount === 1 ? "" : "s"} to unlock 15% off`
                : totalItemsCount < 5
                  ? `15% off unlocked! Add ${5 - totalItemsCount} more for 25% off`
                  : "Maximum 25% Bundle Discount unlocked!"}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="h-2.5 rounded-full bg-[#E4EFE9] overflow-hidden">
            <div
              className="h-full bg-[#C85A32] transition-all duration-300"
              style={{ width: `${Math.min(100, (totalItemsCount / 5) * 100)}%` }}
            />
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto text-sm">
            {totalItemsCount === 0 ? (
              <p className="text-xs text-[#1C3A2F]/60 py-4 text-center">
                Tap &ldquo;Add to Kit&rdquo; on any essentials to start building.
              </p>
            ) : (
              personalProducts
                .filter((p) => (selectedCounts[p.id] || 0) > 0)
                .map((p) => {
                  const qty = selectedCounts[p.id];
                  const defaultVar =
                    p.variants.find((v) => v.isDefault) || p.variants[0];
                  const lineCents =
                    (defaultVar?.priceAudCents ?? p.basePriceAudCents) * qty;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#1C3A2F]/6"
                    >
                      <span className="font-semibold truncate">
                        {qty}x {p.name}
                      </span>
                      <span className="font-bold tabular-nums shrink-0">
                        {formatAudCents(lineCents)}
                      </span>
                    </div>
                  );
                })
            )}
          </div>

          {totalItemsCount > 0 && (
            <div className="p-3 rounded-2xl bg-[#E4EFE9]/75 text-xs font-medium flex items-center gap-2">
              <Leaf className="w-4 h-4 text-[#1C3A2F] shrink-0" />
              <span>
                Estimated swap:{" "}
                <strong className="tabular-nums">
                  ~{totalPlasticReplaced} single-use items
                </strong>
              </span>
            </div>
          )}

          <div className="space-y-1.5 pt-2 border-t border-[#1C3A2F]/10 text-sm tabular-nums">
            <div className="flex justify-between text-[#1C3A2F]/70">
              <span>Standard Total</span>
              <span>{formatAudCents(rawSubtotalCents)}</span>
            </div>
            {discountPct > 0 && (
              <div className="flex justify-between text-emerald-800 font-semibold">
                <span>Bundle Savings ({discountPct}% off)</span>
                <span>
                  -{formatAudCents(rawSubtotalCents - discountedTotalCents)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-lg font-extrabold text-[#1C3A2F] pt-1">
              <span>Kit Total (incl. GST)</span>
              <span>{formatAudCents(discountedTotalCents)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={totalItemsCount === 0}
            onClick={handleAddBundle}
            className="w-full py-4 rounded-full bg-[#C85A32] hover:bg-[#B04A25] disabled:bg-[#1C3A2F]/25 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Check className="w-4 h-4" />
            {discountPct > 0
              ? `Add Kit to Bag — Save ${discountPct}%`
              : "Add Selected Items to Bag"}
          </button>
        </div>
      </div>
    </div>
  );
}
