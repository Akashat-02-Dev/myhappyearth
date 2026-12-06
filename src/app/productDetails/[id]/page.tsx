// src/app/productDetails/[id]/page.tsx
import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductDetailClient from "@/components/productDetails/ProductDetailClient";
import {
  fetchProductByIdOrSlug,
  fetchProductReviews,
} from "@/lib/repositories/catalog";
import { getAppUrl } from "@/lib/env";
import { safeJsonLd } from "@/lib/security/sanitize";

export const revalidate = 300;

export default async function DynamicProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await fetchProductByIdOrSlug(id);

  if (!product) {
    return (
      <div className="min-h-screen bg-[#F9F8F4] flex flex-col text-[#1C3A2F]">
        <Navbar invert={true} permanentInvert={true} />
        <div className="flex-grow flex flex-col items-center justify-center gap-4 text-center px-6 pt-32 pb-20">
          <h1 className="text-3xl md:text-4xl font-extrabold">
            Product Not Found
          </h1>
          <p className="text-[#1C3A2F]/70 max-w-md">
            We couldn&apos;t locate that swap item. Explore our full Australian sustainable range instead.
          </p>
          <Link
            href="/products/shop?path=personal"
            className="mt-2 px-7 py-3.5 rounded-full bg-[#C85A32] hover:bg-[#B04A25] text-white font-bold text-sm transition-colors"
          >
            Return to Shop
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const reviews = await fetchProductReviews(product.id);
  const defaultVar =
    product.variants.find((v) => v.isDefault) || product.variants[0];
  const priceDollars = (
    (defaultVar?.priceAudCents ?? product.basePriceAudCents) / 100
  ).toFixed(2);
  const totalStock = defaultVar
    ? defaultVar.stockSydney + defaultVar.stockBrisbane
    : 20;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.descriptionMd,
    image: product.imageUrls,
    sku: defaultVar?.sku || product.slug,
    brand: {
      "@type": "Brand",
      name: "My Happy Earth",
    },
    offers: {
      "@type": "Offer",
      url: `${getAppUrl()}/productDetails/${product.slug}`,
      priceCurrency: "AUD",
      price: priceDollars,
      availability:
        totalStock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.avgRating.toFixed(1),
      reviewCount: Math.max(1, product.reviewCount),
    },
  };

  return (
    <main className="min-h-screen flex flex-col bg-[#F9F8F4]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <Navbar invert={true} permanentInvert={true} />
      <ProductDetailClient product={product} initialReviews={reviews} />
      <Footer />
    </main>
  );
}
