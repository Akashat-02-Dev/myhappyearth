// src/components/products/JourneyCtaPanel.tsx
"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

interface JourneyCtaPanelProps {
  icon: string;
  title: string;
  subtitle: string;
  buttonText: string;
  linkUrl: string;
  imageUrl: string;
  theme: "light" | "dark";
}

export default function JourneyCtaPanel({
  icon,
  title,
  subtitle,
  buttonText,
  linkUrl,
  imageUrl,
  theme,
}: JourneyCtaPanelProps) {
  const isLight = theme === "light";

  return (
    <div
      className={`group flex flex-col h-full rounded-[2rem] overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border ${
        isLight
          ? "bg-white border-[#1C3A2F]/10 text-[#1C3A2F]"
          : "bg-[#1C3A2F] border-white/10 text-[#F9F8F4]"
      }`}
    >
      <div className="relative w-full h-64 sm:h-72 overflow-hidden bg-[#E4EFE9]">
        <Image
          src={imageUrl}
          alt={title}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          loading="lazy"
          className="object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"
        />
        <div
          className={`absolute inset-0 bg-gradient-to-b from-transparent ${
            isLight ? "to-white/25" : "to-[#1C3A2F]/35"
          }`}
        />
      </div>

      <div className="flex flex-col flex-grow p-7 md:p-9 relative">
        <div
          className={`absolute -top-6 left-7 md:left-9 flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm shadow-md border backdrop-blur-md z-10 ${
            isLight
              ? "bg-[#F9F8F4] border-[#1C3A2F]/10 text-[#1C3A2F]"
              : "bg-[#1C3A2F] border-white/15 text-[#E4EFE9]"
          }`}
        >
          <span className="text-lg">{icon}</span>
        </div>

        <div className="mt-3 flex-grow">
          <h3 className="text-2xl lg:text-3xl font-extrabold mb-2">{title}</h3>
          <p
            className={`text-sm lg:text-base font-medium leading-relaxed ${
              isLight ? "text-[#1C3A2F]/75" : "text-[#F9F8F4]/80"
            }`}
          >
            {subtitle}
          </p>
        </div>

        <div className="mt-8">
          <Link
            href={linkUrl}
            className={`inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-7 py-3.5 rounded-full font-bold text-sm transition-colors shadow-sm ${
              isLight
                ? "bg-[#C85A32] hover:bg-[#B04A25] text-white"
                : "bg-[#E4EFE9] hover:bg-white text-[#1C3A2F]"
            }`}
          >
            {buttonText}
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
}
