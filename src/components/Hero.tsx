// src/components/Hero.tsx
"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Sparkles, Star, Truck, ShieldCheck, ArrowRight } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";

const heroSlides = [
  { image: "/hero-bg.png", alt: "Australian eco-friendly home living" },
  { image: "/hero-bg-2.jpg", alt: "Natural sustainable kitchen essentials" },
  { image: "/hero-bg-3.png", alt: "Zero-waste household refill station" },
  { image: "/hero-bg-4.png", alt: "Plastic-free Australian family home" },
];

export default function Hero() {
  const [currentBgIndex, setCurrentBgIndex] = useState(0);
  const [mountedSlides, setMountedSlides] = useState<boolean[]>([
    true,
    false,
    false,
    false,
  ]);
  const openQuiz = useCartStore((s) => s.openQuiz);

  useEffect(() => {
    const slideInterval = setInterval(() => {
      setCurrentBgIndex((prev) =>
        prev === heroSlides.length - 1 ? 0 : prev + 1
      );
    }, 5000);

    return () => clearInterval(slideInterval);
  }, []);

  // Pre-mount only the upcoming slide off the critical LCP path
  useEffect(() => {
    const nextIndex = (currentBgIndex + 1) % heroSlides.length;
    const timer = setTimeout(() => {
      setMountedSlides((prev) => {
        if (prev[nextIndex]) return prev;
        const next = [...prev];
        next[nextIndex] = true;
        return next;
      });
    }, 1500);

    return () => clearTimeout(timer);
  }, [currentBgIndex]);

  return (
    <section className="relative w-full min-h-[92vh] flex flex-col justify-center pt-36 pb-16 overflow-hidden bg-[#1C3A2F]">
      {heroSlides.map((slide, index) => {
        const shouldMount = index === 0 || mountedSlides[index];
        return (
          <div
            key={slide.image}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              index === currentBgIndex
                ? "opacity-100"
                : "opacity-0 pointer-events-none"
            }`}
          >
            {shouldMount &&
              (index === 0 ? (
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  sizes="100vw"
                  quality={85}
                  preload
                  fetchPriority="high"
                  className="object-cover object-center brightness-[0.52]"
                />
              ) : (
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  sizes="100vw"
                  quality={85}
                  loading="eager"
                  fetchPriority="low"
                  className="object-cover object-center brightness-[0.52]"
                />
              ))}
            {index === currentBgIndex && (
              <div className="absolute inset-0 bg-gradient-to-r from-[#1C3A2F]/80 via-[#1C3A2F]/55 to-transparent" />
            )}
          </div>
        );
      })}

      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 md:px-12 flex flex-col items-start text-left text-[#F9F8F4] gap-7">
        {/* Social Proof Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F9F8F4]/15 backdrop-blur-md border border-white/20 text-xs sm:text-sm font-semibold">
          <span className="flex items-center gap-0.5 text-[#FBBF24]">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="w-3.5 h-3.5 fill-current" />
            ))}
          </span>
          <span>4.9★ Rated by 3,500+ Australian Households</span>
        </div>

        <h1 className="max-w-3xl text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold leading-[1.06] tracking-tight">
          Plastic-free daily rituals,{" "}
          <span className="font-serif italic font-normal text-[#E4EFE9]">
            effortlessly Australian.
          </span>
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-[#F9F8F4]/90 leading-relaxed max-w-2xl">
          Upgrade your kitchen, bathroom, and on-the-go routine with AS 5810 home-compostable &amp; reusable essentials. Same-day dispatch from Sydney NSW &amp; Brisbane QLD.
        </p>

        {/* Primary Dual CTAs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto">
          <Link
            href="/products/shop?path=personal"
            className="inline-flex items-center justify-center gap-2 bg-[#C85A32] hover:bg-[#B04A25] text-white px-8 py-4 rounded-full font-bold text-base shadow-lg transition-colors"
          >
            Shop Best Sellers
            <ArrowRight className="w-4 h-4" />
          </Link>

          <button
            type="button"
            onClick={openQuiz}
            className="inline-flex items-center justify-center gap-2 bg-[#F9F8F4] hover:bg-[#E4EFE9] text-[#1C3A2F] px-8 py-4 rounded-full font-bold text-base shadow-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#C85A32]" />
            Take 60s Swap Quiz (-20%)
          </button>

          <Link
            href="/products/bundle"
            className="inline-flex items-center justify-center gap-2 border border-white/35 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white px-6 py-4 rounded-full font-semibold text-sm transition-colors"
          >
            Build a Bundle (-25%)
          </Link>
        </div>

        {/* Substantiated Trust & Logistics Strip */}
        <div className="mt-4 pt-6 border-t border-white/20 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8 text-xs sm:text-sm font-medium text-[#F9F8F4]/90 w-full max-w-3xl">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#E4EFE9] shrink-0" />
            <span>Free AusPost Shipping over A$79</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#E4EFE9] shrink-0" />
            <span>AS 5810 &amp; FSC Material Proof</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#E4EFE9] shrink-0" />
            <span>30-Day Love-It Free Returns</span>
          </div>
        </div>
      </div>
    </section>
  );
}
