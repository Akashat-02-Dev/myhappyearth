// src/app/products/commercial/page.tsx
"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RichCategoryCard from "@/components/products/RichCategoryCard";
import { commercialCategories } from "@/data/productsCategoriesData";
import { ArrowLeft } from "lucide-react";

export default function CommercialShopPage() {
  const router = useRouter();

  return (
    <main className="relative w-full bg-[#1C3A2F] min-h-screen flex flex-col">
      <Navbar invert={true} isLockedDark={true} />

      <div className="pt-36 px-6 md:px-12 lg:px-24 w-full max-w-[1400px] mx-auto z-10 relative">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase transition-colors text-[#E4EFE9] hover:text-white group cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />{" "}
          Back
        </button>
      </div>

      <div className="pt-8 pb-14 px-6 md:px-12 lg:px-24 text-center space-y-4">
        <span className="inline-block px-3.5 py-1 rounded-full bg-white/10 text-[#E4EFE9] font-bold tracking-widest uppercase text-xs">
          Path 2: Earth at Scale
        </span>
        <h1 className="text-4xl md:text-6xl font-extrabold text-[#F9F8F4]">
          Commercial Bundles &amp; Wholesale
        </h1>
        <p className="text-base md:text-lg text-[#F9F8F4]/80 max-w-2xl mx-auto font-medium leading-relaxed">
          Sustainability for hotels, cafés, offices, and short-stay hosts across Australia. Request custom branding or bulk supply quotes directly.
        </p>
        <div className="pt-2">
          <Link
            href="/enquiry?type=wholesale"
            className="inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-[#C85A32] hover:bg-[#B04A25] text-white text-sm font-bold transition-colors shadow-md"
          >
            Request Commercial Quote
          </Link>
        </div>
      </div>

      <div className="flex-grow px-6 md:px-12 lg:px-24 pb-24">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {commercialCategories.map((cat, idx) => (
            <RichCategoryCard
              key={cat.id}
              category={cat}
              theme="dark"
              priority={idx < 3}
            />
          ))}
        </div>
      </div>

      <Footer />
    </main>
  );
}
