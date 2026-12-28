// src/components/blog/BlogHero.tsx
import React from "react";
import Image from "next/image";

export default function BlogHero() {
  return (
    <section className="relative w-full h-[52vh] min-h-[440px] max-h-[560px] flex flex-col items-center justify-center overflow-hidden bg-[#1C3A2F]">
      <Image
        src="/images/blog/blog-hero.jpeg"
        alt="Sustainable Australian home and living guides"
        fill
        sizes="100vw"
        className="object-cover object-center"
        preload
        fetchPriority="high"
      />

      <div className="absolute inset-0 bg-gradient-to-b from-[#1C3A2F]/70 via-[#1C3A2F]/45 to-[#1C3A2F]/75" />

      <div className="relative z-10 text-center px-6 max-w-4xl mx-auto flex flex-col gap-4 pt-24">
        <span className="inline-block mx-auto px-3.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-[#E4EFE9] text-xs font-bold uppercase tracking-widest">
          My Happy Earth Journal
        </span>
        <h1 className="text-4xl md:text-6xl font-extrabold text-[#F9F8F4] drop-shadow-lg leading-tight">
          Guides &amp; Stories for{" "}
          <span className="font-serif italic font-normal text-[#E4EFE9]">
            Circular Living
          </span>
        </h1>
        <p className="text-base md:text-lg text-[#F9F8F4]/90 max-w-2xl mx-auto">
          Evidence-backed composting guides, kitchen swap tips, and Australian sustainability insights.
        </p>
      </div>
    </section>
  );
}
