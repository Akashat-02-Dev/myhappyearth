// src/components/AnnouncementBar.tsx
"use client";

import Link from "next/link";
import { Truck, Sparkles } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";

export default function AnnouncementBar() {
  const openQuiz = useCartStore((s) => s.openQuiz);

  return (
    <div className="w-full bg-[#1C3A2F] text-[#F9F8F4] text-xs sm:text-[13px] font-medium py-2 px-4 border-b border-white/10 relative z-50">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center">
        <span className="inline-flex items-center gap-1.5">
          <Truck className="w-3.5 h-3.5 text-[#E4EFE9]" />
          Free Carbon-Neutral AusPost Shipping over{" "}
          <strong className="tabular-nums font-semibold">A$79</strong>
        </span>
        <span className="hidden md:inline text-white/30">•</span>
        <span className="hidden md:inline text-[#E4EFE9]">
          Same-Day Dispatch from Sydney NSW &amp; Brisbane QLD
        </span>
        <span className="hidden sm:inline text-white/30">•</span>
        <button
          type="button"
          onClick={openQuiz}
          className="inline-flex items-center gap-1 underline underline-offset-4 decoration-[#E4EFE9]/60 hover:text-[#E4EFE9] transition-colors cursor-pointer"
        >
          <Sparkles className="w-3 h-3" />
          Take the 60s Swap Quiz (-20%)
        </button>
        <span className="hidden lg:inline text-white/30">•</span>
        <Link
          href="/products/bundle"
          className="hidden lg:inline underline underline-offset-4 decoration-white/40 hover:text-[#E4EFE9] transition-colors"
        >
          Build a Bundle (Up to 25% Off)
        </Link>
      </div>
    </div>
  );
}
