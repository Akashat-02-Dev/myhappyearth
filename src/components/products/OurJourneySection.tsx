// src/components/products/OurJourneySection.tsx
"use client";

import React from "react";
import Image from "next/image";
import JourneyCtaPanel from "./JourneyCtaPanel";

const journeyPaths = [
  {
    id: "path-1",
    icon: "🌱",
    title: "Everyday Earth",
    subtitle: "Plastic-free swaps for your Australian kitchen, bathroom, and daily commute.",
    buttonText: "Explore Personal Shop",
    linkUrl: "/products/personal",
    imageUrl:
      "https://images.unsplash.com/photo-1679466230930-4c53a8f0a699?q=80&w=1224&auto=format&fit=crop",
    theme: "light" as const,
  },
  {
    id: "path-2",
    icon: "🌏",
    title: "Earth at Scale",
    subtitle: "Wholesale & custom eco-hospitality supply for hotels, cafés, offices, and events.",
    buttonText: "Explore Commercial Shop",
    linkUrl: "/products/commercial",
    imageUrl:
      "https://plus.unsplash.com/premium_photo-1737180621286-c2250ccce178?q=80&w=1170&auto=format&fit=crop",
    theme: "dark" as const,
  },
];

export default function OurJourneySection() {
  return (
    <section
      className="relative py-20 px-6 md:px-12 lg:px-24 bg-cover bg-center bg-[#F9F8F4]"
      style={{ backgroundImage: "url('/images/journey-bg.jpg')" }}
    >
      <div className="absolute inset-0 bg-[#F9F8F4]/78 backdrop-blur-sm" />

      <div className="container relative mx-auto px-4 max-w-6xl z-10">
        <div className="text-center mb-14 flex flex-col items-center">
          <span className="px-3.5 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] font-bold tracking-widest uppercase text-xs mb-3">
            Choose Your Path
          </span>
          <div className="flex items-center gap-3 text-3xl md:text-5xl font-extrabold text-[#1C3A2F]">
            <Image
              src="/logo.png"
              alt="My Happy Earth Logo"
              width={400}
              height={100}
              quality={100}
              loading="lazy"
              className="w-auto h-14 md:h-16 object-contain"
            />
            <span>My Happy Earth</span>
          </div>
          <p className="font-sans font-medium text-base md:text-lg text-[#1C3A2F]/75 mt-3 max-w-2xl">
            Whether you are upgrading a family home or outfitting a hospitality venue, pick the track tailored to you.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
          {journeyPaths.map((panel) => (
            <JourneyCtaPanel key={panel.id} {...panel} />
          ))}
        </div>
      </div>
    </section>
  );
}
