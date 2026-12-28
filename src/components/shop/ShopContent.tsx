// src/components/shop/ShopContent.tsx
"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Sparkles, PackagePlus } from "lucide-react";
import Header from "@/components/shop/Header";
import Sidebar from "@/components/shop/Sidebar";
import ProductCard from "@/components/shop/ProductCard";
import type { CategoryRecord, ProductRecord } from "@/types/commerce";
import { useCartStore } from "@/store/useCartStore";

interface ShopContentProps {
  initialProducts: ProductRecord[];
  initialCategories: CategoryRecord[];
}

export default function ShopContent({
  initialProducts,
  initialCategories,
}: ShopContentProps) {
  const searchParams = useSearchParams();
  const openQuiz = useCartStore((s) => s.openQuiz);

  const paramsKey = `${searchParams.get("category") ?? ""}|${searchParams.get("path") ?? ""}`;
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryOverride, setCategoryOverride] = useState<{
    key: string;
    value: string;
  } | null>(null);
  const [pathOverride, setPathOverride] = useState<{
    key: string;
    value: string;
  } | null>(null);

  const selectedCategory =
    categoryOverride?.key === paramsKey
      ? categoryOverride.value
      : searchParams.get("category") || "All";
  const currentPath =
    pathOverride?.key === paramsKey
      ? pathOverride.value
      : searchParams.get("path") || "personal";

  const setSelectedCategory = (value: string) =>
    setCategoryOverride({ key: paramsKey, value });
  const setCurrentPath = (value: string) =>
    setPathOverride({ key: paramsKey, value });

  const [sortOption, setSortOption] = useState("best_seller");
  const [maxPrice, setMaxPrice] = useState(120);
  const [selectedRoom, setSelectedRoom] = useState("All");
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [selectedCerts, setSelectedCerts] = useState<string[]>([]);

  const headerCategories = useMemo(() => {
    const scoped = initialCategories.filter((c) =>
      currentPath === "commercial"
        ? c.channel === "commercial" || c.channel === "both"
        : currentPath === "personal"
          ? c.channel === "personal" || c.channel === "both"
          : true
    );
    return ["All", ...scoped.map((c) => c.name)];
  }, [initialCategories, currentPath]);

  const availableMaterials = useMemo(() => {
    const set = new Set<string>();
    initialProducts.forEach((p) => p.materials.forEach((m) => set.add(m)));
    return Array.from(set).sort();
  }, [initialProducts]);

  const availableCerts = useMemo(() => {
    const set = new Set<string>();
    initialProducts.forEach((p) =>
      p.ecoCertifications.forEach((c) => set.add(c.code))
    );
    return Array.from(set).sort();
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    let list = initialProducts.filter((p) => {
      if (currentPath === "commercial") {
        return p.channel === "commercial" || p.channel === "both";
      }
      if (currentPath === "personal") {
        return p.channel === "personal" || p.channel === "both";
      }
      return true;
    });

    if (selectedCategory !== "All") {
      list = list.filter(
        (p) =>
          p.categoryNames.includes(selectedCategory) ||
          p.categorySlugs.includes(selectedCategory.toLowerCase())
      );
    }

    if (selectedRoom !== "All") {
      list = list.filter((p) =>
        p.roomTags.some((r) => r.toLowerCase() === selectedRoom.toLowerCase())
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.descriptionMd.toLowerCase().includes(q) ||
          p.materials.some((m) => m.toLowerCase().includes(q))
      );
    }

    list = list.filter((p) => p.basePriceAudCents / 100 <= maxPrice);

    if (selectedMaterials.length > 0) {
      list = list.filter((p) =>
        p.materials.some((m) => selectedMaterials.includes(m))
      );
    }

    if (selectedCerts.length > 0) {
      list = list.filter((p) =>
        p.ecoCertifications.some((c) => selectedCerts.includes(c.code))
      );
    }

    const sorted = [...list];
    switch (sortOption) {
      case "price_low":
        sorted.sort((a, b) => a.basePriceAudCents - b.basePriceAudCents);
        break;
      case "price_high":
        sorted.sort((a, b) => b.basePriceAudCents - a.basePriceAudCents);
        break;
      case "alphabetical":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "best_seller":
      default:
        sorted.sort(
          (a, b) => Number(b.isBestseller) - Number(a.isBestseller) || b.avgRating - a.avgRating
        );
        break;
    }

    return sorted;
  }, [
    initialProducts,
    currentPath,
    selectedCategory,
    selectedRoom,
    searchQuery,
    maxPrice,
    selectedMaterials,
    selectedCerts,
    sortOption,
  ]);

  return (
    <div className="flex-grow pt-36 pb-16 px-5 md:px-10 lg:px-16 flex flex-col gap-8 max-w-7xl mx-auto w-full">
      {/* Storefront Path & Bundle Banner */}
      <div className="rounded-3xl bg-white border border-[#1C3A2F]/8 p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <button
              type="button"
              onClick={() => {
                setCurrentPath("personal");
                setSelectedCategory("All");
              }}
              className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                currentPath !== "commercial"
                  ? "bg-[#1C3A2F] text-white"
                  : "bg-[#F9F8F4] text-[#1C3A2F]"
              }`}
            >
              Everyday Earth (Home)
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrentPath("commercial");
                setSelectedCategory("All");
              }}
              className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                currentPath === "commercial"
                  ? "bg-[#1C3A2F] text-white"
                  : "bg-[#F9F8F4] text-[#1C3A2F]"
              }`}
            >
              Earth at Scale (Commercial)
            </button>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#1C3A2F]">
            {currentPath === "commercial"
              ? "Commercial Zero-Waste Supply"
              : "Australian Sustainable Essentials"}
          </h1>
          <p className="text-sm text-[#1C3A2F]/75 mt-1">
            All prices in AUD inclusive of 10% GST. Same-day dispatch from Sydney NSW &amp; Brisbane QLD.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/products/bundle"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#E4EFE9] hover:bg-[#1C3A2F] hover:text-white text-[#1C3A2F] text-xs md:text-sm font-bold transition-colors"
          >
            <PackagePlus className="w-4 h-4" />
            Build a Swap Kit (-25%)
          </Link>
          <button
            type="button"
            onClick={openQuiz}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#C85A32] hover:bg-[#B04A25] text-white text-xs md:text-sm font-bold transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            60s Swap Quiz
          </button>
        </div>
      </div>

      <Header
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        availableCategories={headerCategories}
      />

      <div className="w-full flex flex-col lg:flex-row gap-10">
        <div className="w-full lg:w-[290px] shrink-0">
          <Sidebar
            sortOption={sortOption}
            setSortOption={setSortOption}
            maxPrice={maxPrice}
            setMaxPrice={setMaxPrice}
            selectedRoom={selectedRoom}
            setSelectedRoom={setSelectedRoom}
            selectedMaterials={selectedMaterials}
            setSelectedMaterials={setSelectedMaterials}
            availableMaterials={availableMaterials}
            selectedCerts={selectedCerts}
            setSelectedCerts={setSelectedCerts}
            availableCerts={availableCerts}
          />
        </div>

        <div className="flex-1 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[#1C3A2F]/70 tabular-nums">
              Showing {filteredProducts.length} sustainable swaps
            </p>
            {(selectedMaterials.length > 0 ||
              selectedCerts.length > 0 ||
              selectedRoom !== "All" ||
              selectedCategory !== "All" ||
              searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setSelectedRoom("All");
                  setSelectedMaterials([]);
                  setSelectedCerts([]);
                  setSearchQuery("");
                  setMaxPrice(120);
                }}
                className="text-xs font-bold text-[#C85A32] hover:underline cursor-pointer"
              >
                Reset all filters
              </button>
            )}
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currentPath={currentPath}
                  priority={idx < 3}
                />
              ))}
            </div>
          ) : (
            <div className="p-12 rounded-3xl bg-white border border-[#1C3A2F]/8 text-center space-y-3">
              <p className="font-bold text-lg text-[#1C3A2F]">
                No swaps match these filters
              </p>
              <p className="text-sm text-[#1C3A2F]/70">
                Try clearing a material filter or increasing the maximum price slider.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
