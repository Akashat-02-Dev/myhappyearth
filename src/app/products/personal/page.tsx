// src/app/products/personal/page.tsx
"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RichCategoryCard from "@/components/products/RichCategoryCard";
import { personalCategories } from "@/data/productsCategoriesData";
import { ArrowLeft, Sparkles, PackagePlus } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";

export default function PersonalShopPage() {
  const router = useRouter();
  const openQuiz = useCartStore((s) => s.openQuiz);

  return (
    <main className="relative w-full bg-[#F9F8F4] min-h-screen flex flex-col text-[#1C3A2F]">
      <Navbar invert={true} permanentInvert={true} />

      <div className="pt-36 px-6 md:px-12 lg:px-24 w-full max-w-[1400px] mx-auto">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase transition-colors text-[#1C3A2F]/70 hover:text-[#C85A32] group cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />{" "}
          Back
        </button>
      </div>

      <div className="pt-8 pb-12 px-6 md:px-12 lg:px-24 text-center space-y-5">
        <span className="inline-block px-3.5 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] font-bold tracking-widest uppercase text-xs">
          Path 1: Everyday Earth
        </span>
        <h1 className="text-4xl md:text-6xl font-extrabold text-[#1C3A2F]">
          Personal Swaps for Australian Homes
        </h1>
        <p className="text-base md:text-lg text-[#1C3A2F]/75 max-w-2xl mx-auto font-medium leading-relaxed">
          Choose a room collection below, build a 3+ item Starter Kit for up to 25% off, or take our 60-second Swap Quiz.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/products/shop?path=personal"
            className="px-6 py-3 rounded-full bg-[#C85A32] hover:bg-[#B04A25] text-white text-sm font-bold transition-colors shadow-sm"
          >
            Shop All Personal Swaps
          </Link>
          <Link
            href="/products/bundle"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E4EFE9] hover:bg-[#1C3A2F] hover:text-white text-[#1C3A2F] text-sm font-bold transition-colors"
          >
            <PackagePlus className="w-4 h-4" />
            Build a Bundle (-25%)
          </Link>
          <button
            type="button"
            onClick={openQuiz}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-[#1C3A2F]/15 hover:border-[#C85A32] text-[#1C3A2F] text-sm font-bold transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#C85A32]" />
            Take 60s Quiz (-20%)
          </button>
        </div>
      </div>

      <div className="flex-grow px-6 md:px-12 lg:px-24 pb-24">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {personalCategories.map((cat, idx) => (
            <RichCategoryCard
              key={cat.id}
              category={cat}
              theme="light"
              priority={idx < 3}
            />
          ))}
        </div>
      </div>

      <Footer />
    </main>
  );
}
