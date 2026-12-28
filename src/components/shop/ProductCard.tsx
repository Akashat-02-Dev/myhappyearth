// src/components/shop/ProductCard.tsx
"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Plus, Star, AlertCircle } from "lucide-react";
import type { ProductRecord } from "@/types/commerce";
import { useCartStore } from "@/store/useCartStore";
import { formatAudCents } from "@/lib/stripe";

interface ProductCardProps {
  product: ProductRecord;
  currentPath?: string;
  priority?: boolean;
}

export default function ProductCard({
  product,
  currentPath,
  priority = false,
}: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const defaultVariant =
    product.variants.find((v) => v.isDefault) || product.variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    defaultVariant?.id || ""
  );
  const [added, setAdded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [hoverImgError, setHoverImgError] = useState(false);
  const [hoverActivated, setHoverActivated] = useState(false);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || defaultVariant;

  const primaryImg = imgError
    ? "/products/organic-living.jpg"
    : activeVariant?.imageUrl ||
      product.imageUrls[0] ||
      "/products/organic-living.jpg";
  const lifestyleImg = hoverImgError
    ? primaryImg
    : product.lifestyleImageUrl || product.imageUrls[1] || primaryImg;

  const priceCents =
    activeVariant?.priceAudCents ?? product.basePriceAudCents;

  const totalStock = activeVariant
    ? activeVariant.stockSydney + activeVariant.stockBrisbane
    : 50;
  const isLowStock =
    activeVariant &&
    (activeVariant.stockSydney <= activeVariant.lowStockThreshold ||
      activeVariant.stockBrisbane <= activeVariant.lowStockThreshold);

  const isCommercial =
    currentPath === "commercial" || product.channel === "commercial";

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!activeVariant) return;

    addItem(
      {
        productId: product.id,
        slug: product.slug,
        variantId: activeVariant.id,
        variantTitle: activeVariant.title,
        name: product.name,
        imageUrl: primaryImg,
        unitPriceCents: priceCents,
        quantity: 1,
        purchaseType: "one_time",
        subDiscountPct: product.subDiscountPct,
        plasticItemsReplacedEst: product.plasticItemsReplacedEst,
      },
      true
    );

    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <div className="bg-white rounded-3xl border border-[#1C3A2F]/8 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden group h-full">
      {/* Dual-image hover swap */}
      <Link
        href={`/productDetails/${product.slug}`}
        onMouseEnter={() => setHoverActivated(true)}
        onFocus={() => setHoverActivated(true)}
        className="relative w-full aspect-square bg-[#F9F8F4] overflow-hidden block"
      >
        <Image
          src={primaryImg}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className={`object-cover transition-opacity duration-500 ${
            lifestyleImg !== primaryImg ? "group-hover:opacity-0" : ""
          }`}
          onError={() => setImgError(true)}
        />
        {hoverActivated && lifestyleImg !== primaryImg && !hoverImgError && (
          <Image
            src={lifestyleImg}
            alt={`${product.name} lifestyle`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
            loading="eager"
            className="object-cover opacity-0 transition-all duration-500 group-hover:opacity-100 group-hover:scale-105"
            onError={() => setHoverImgError(true)}
          />
        )}

        {/* Badges */}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
          <div className="flex flex-wrap gap-1.5">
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

          {isLowStock && totalStock > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D97706] text-white text-[11px] font-bold shadow-xs">
              <AlertCircle className="w-3 h-3" />
              Low Stock
            </span>
          )}
        </div>
      </Link>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-[#1C3A2F]/65">
          <span className="font-semibold uppercase tracking-wider text-[11px]">
            {product.roomTags[0] || product.categoryNames[0] || "Everyday Swap"}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums font-medium">
            <Star className="w-3.5 h-3.5 fill-[#C85A32] text-[#C85A32]" />
            {product.avgRating.toFixed(1)} ({product.reviewCount})
          </span>
        </div>

        <Link
          href={`/productDetails/${product.slug}`}
          className="font-bold text-lg text-[#1C3A2F] hover:text-[#C85A32] transition-colors leading-snug"
        >
          {product.name}
        </Link>

        <p className="text-xs text-[#1C3A2F]/70 line-clamp-2 leading-relaxed">
          {product.subtitle || product.descriptionMd}
        </p>

        {/* Quick-Add Variant Pills */}
        {product.variants.length > 1 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {product.variants.map((variant) => {
              const isSelected = variant.id === activeVariant?.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setSelectedVariantId(variant.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#1C3A2F] text-white border-[#1C3A2F]"
                      : "bg-[#F9F8F4] text-[#1C3A2F]/80 border-[#1C3A2F]/15 hover:border-[#1C3A2F]"
                  }`}
                >
                  {variant.title.split("—")[0].trim()}
                </button>
              );
            })}
          </div>
        )}

        {/* Footer Price + Action */}
        <div className="mt-auto pt-3 border-t border-[#1C3A2F]/8 flex items-center justify-between gap-3">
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
            <p className="text-[11px] text-[#1C3A2F]/60">incl. 10% GST</p>
          </div>

          {isCommercial ? (
            <Link
              href={`/enquiry?product=${encodeURIComponent(product.name)}&type=Business`}
              className="px-4 py-2.5 rounded-full bg-[#1C3A2F] hover:bg-[#C85A32] text-white text-xs font-bold transition-colors"
            >
              Bulk Quote
            </Link>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleQuickAdd}
              className={`px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                added
                  ? "bg-emerald-700 text-white"
                  : "bg-[#C85A32] hover:bg-[#B04A25] text-white"
              }`}
            >
              {added ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Added ✓
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  Add to Bag
                </>
              )}
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
}
