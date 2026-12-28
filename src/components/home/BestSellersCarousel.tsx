// src/components/home/BestSellersCarousel.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Check, Plus, Star, ArrowRight, RefreshCw } from "lucide-react";
import type { ProductRecord } from "@/types/commerce";
import { useCartStore } from "@/store/useCartStore";
import { formatAudCents } from "@/lib/stripe";

export default function BestSellersCarousel({
  products,
}: {
  products: ProductRecord[];
}) {
  const addItem = useCartStore((s) => s.addItem);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [hoveredCards, setHoveredCards] = useState<Record<string, boolean>>({});

  const bestsellers = products.filter((p) => p.isBestseller).slice(0, 6);
  const itemsToRender = bestsellers.length > 0 ? bestsellers : products.slice(0, 6);

  const handleQuickAdd = (product: ProductRecord) => {
    const defaultVar =
      product.variants.find((v) => v.isDefault) || product.variants[0];
    if (!defaultVar) return;

    addItem(
      {
        productId: product.id,
        slug: product.slug,
        variantId: defaultVar.id,
        variantTitle: defaultVar.title,
        name: product.name,
        imageUrl: defaultVar.imageUrl || product.imageUrls[0],
        unitPriceCents: defaultVar.priceAudCents,
        quantity: 1,
        purchaseType: product.isSubscribable ? "subscription" : "one_time",
        intervalWeeks: product.isSubscribable ? 8 : undefined,
        subDiscountPct: product.subDiscountPct,
        plasticItemsReplacedEst: product.plasticItemsReplacedEst,
      },
      true
    );

    setRecentlyAddedId(product.id);
    setTimeout(() => setRecentlyAddedId(null), 1500);
  };

  return (
    <section className="max-w-7xl mx-auto px-6 md:px-12 py-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-xs font-bold uppercase tracking-wider mb-3">
            Everyday Earth Best Sellers
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-[#1C3A2F]">
            Most-Loved Australian Swaps
          </h2>
          <p className="text-sm md:text-base text-[#1C3A2F]/75 mt-1.5 max-w-xl">
            GST-inclusive AUD pricing, transparent material sourcing, and instant Subscribe &amp; Save 15% on pantry &amp; bathroom refills.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/products/bundle"
            className="px-5 py-2.5 rounded-full bg-[#E4EFE9] hover:bg-[#1C3A2F] hover:text-white text-[#1C3A2F] text-sm font-bold transition-colors"
          >
            Build a 3+ Item Bundle
          </Link>
          <Link
            href="/products/shop?path=personal"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#C85A32] hover:underline"
          >
            View all swaps <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {itemsToRender.map((product) => {
          const defaultVar =
            product.variants.find((v) => v.isDefault) || product.variants[0];
          const priceCents = defaultVar?.priceAudCents ?? product.basePriceAudCents;
          const primaryImg = brokenImages[product.id]
            ? "/products/organic-living.jpg"
            : product.imageUrls[0] || "/products/organic-living.jpg";
          const hoverImg = brokenImages[product.id]
            ? "/products/organic-living.jpg"
            : product.lifestyleImageUrl || product.imageUrls[1] || primaryImg;
          const isAdded = recentlyAddedId === product.id;

          return (
            <div
              key={product.id}
              className="group rounded-3xl bg-white border border-[#1C3A2F]/8 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col"
            >
              <Link
                href={`/productDetails/${product.slug}`}
                onMouseEnter={() =>
                  setHoveredCards((prev) =>
                    prev[product.id] ? prev : { ...prev, [product.id]: true }
                  )
                }
                onFocus={() =>
                  setHoveredCards((prev) =>
                    prev[product.id] ? prev : { ...prev, [product.id]: true }
                  )
                }
                className="relative h-64 w-full bg-[#F9F8F4] overflow-hidden block"
              >
                <Image
                  src={primaryImg}
                  alt={product.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  loading="lazy"
                  className={`object-cover transition-opacity duration-500 ${
                    hoverImg !== primaryImg ? "group-hover:opacity-0" : ""
                  }`}
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [product.id]: true }))
                  }
                />
                {hoveredCards[product.id] &&
                  hoverImg !== primaryImg &&
                  !brokenImages[product.id] && (
                    <Image
                      src={hoverImg}
                      alt={`${product.name} in home context`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      loading="eager"
                      className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 scale-105"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [product.id]: true }))
                      }
                    />
                  )}

                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  {product.badge && (
                    <span className="px-2.5 py-1 rounded-full bg-[#F9F8F4]/95 backdrop-blur-sm text-[#1C3A2F] text-[11px] font-bold shadow-xs">
                      {product.badge}
                    </span>
                  )}
                  {product.ecoCertifications[0] && (
                    <span className="px-2.5 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-[11px] font-bold">
                      {product.ecoCertifications[0].code}
                    </span>
                  )}
                </div>
              </Link>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#1C3A2F]/70 mb-1.5">
                    <span className="font-semibold">
                      {product.roomTags[0] || "Home"}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#C85A32] text-[#C85A32]" />
                      {product.avgRating.toFixed(1)} ({product.reviewCount})
                    </span>
                  </div>

                  <Link
                    href={`/productDetails/${product.slug}`}
                    className="font-bold text-lg text-[#1C3A2F] hover:text-[#C85A32] transition-colors line-clamp-1"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-[#1C3A2F]/70 mt-1 line-clamp-2">
                    {product.subtitle || product.descriptionMd}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-[#1C3A2F]/8 flex items-center justify-between gap-3">
                  <div className="tabular-nums">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-lg font-extrabold text-[#1C3A2F]">
                        {formatAudCents(priceCents)}
                      </span>
                      {product.compareAtPriceCents && (
                        <span className="text-xs line-through text-[#1C3A2F]/45">
                          {formatAudCents(product.compareAtPriceCents)}
                        </span>
                      )}
                    </div>
                    {product.isSubscribable && (
                      <p className="text-[11px] text-[#1C3A2F]/70 flex items-center gap-1">
                        <RefreshCw className="w-2.5 h-2.5 text-[#C85A32]" />
                        Save {product.subDiscountPct}% with Auto-Refill
                      </p>
                    )}
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleQuickAdd(product)}
                    className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                      isAdded
                        ? "bg-emerald-700 text-white"
                        : "bg-[#C85A32] hover:bg-[#B04A25] text-white"
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Added
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        Quick Add
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
