// src/components/Testimonials.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import { Star, CheckCircle2, MapPin } from "lucide-react";

const AUSSIE_REVIEWS = [
  {
    text: "Switched our whole sharehouse off yellow plastic sponges six months ago. The loofah scrubbers don't smell sour and go straight in our backyard compost.",
    name: "Hannah M.",
    suburb: "Newtown, NSW 2042",
    product: "Natural Loofah Dish Sponge (3-Pack)",
    photo: "/products/organic-living.jpg",
  },
  {
    text: "Ordered Tuesday at 11am and it arrived in Melbourne on Thursday from the Thornleigh warehouse. Zero tearing in our council FOGO caddy even with wet coffee grounds.",
    name: "Liam T.",
    suburb: "Fitzroy, VIC 3065",
    product: "AS 5810 Compostable Caddy Liners",
    photo: "/images/family-sustainable-kitchen.jpg",
  },
  {
    text: "Love the 12-week toothbrush subscription so we never forget to swap the kids' brushes. Dispatched same day from Holmview QLD!",
    name: "Chloe W.",
    suburb: "Paddington, QLD 4064",
    product: "Soft Bamboo Toothbrushes (4-Pack)",
    photo: "/products/bamboo-kitchenware.jpg",
  },
  {
    text: "Took the Eucalyptus 750ml bottle to Rottnest in 36-degree heat and still had ice clinking at 5pm. Looks sleek on my studio desk too.",
    name: "Samira K.",
    suburb: "Fremantle, WA 6160",
    product: "Coastal Insulated Bottle (750ml)",
    photo: "/products/hydrate-bottles.jpg",
  },
  {
    text: "Finally beeswax wraps that actually stay tacky through Adelaide winter without leaving greasy residue on our sourdough.",
    name: "Daniel R.",
    suburb: "Norwood, SA 5067",
    product: "Australian Beeswax Food Wraps",
    photo: "/products/path-1.jpg",
  },
];

function ReviewCard({ review }: { review: (typeof AUSSIE_REVIEWS)[0] }) {
  return (
    <div className="w-[84vw] sm:w-[360px] md:w-[400px] flex-shrink-0 bg-white rounded-3xl overflow-hidden border border-[#1C3A2F]/8 shadow-sm hover:shadow-xl transition-all duration-300 mx-3 flex flex-col">
      <div className="relative h-44 w-full bg-[#E4EFE9]">
        <Image
          src={review.photo}
          alt={`${review.product} in ${review.suburb}`}
          fill
          sizes="(max-width: 768px) 100vw, 400px"
          loading="lazy"
          className="object-cover"
        />
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F9F8F4]/90 backdrop-blur-md text-[#1C3A2F] text-[11px] font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
          Verified Aussie Buyer
        </span>
      </div>

      <div className="p-6 flex-1 flex flex-col justify-between text-left">
        <div>
          <div className="flex items-center gap-1 text-[#C85A32] mb-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Star key={idx} className="w-4 h-4 fill-current" />
            ))}
          </div>
          <p className="text-sm md:text-[15px] text-[#1C3A2F]/90 leading-relaxed mb-4">
            &ldquo;{review.text}&rdquo;
          </p>
        </div>

        <div className="pt-4 border-t border-[#1C3A2F]/8 flex items-center justify-between gap-2">
          <div>
            <p className="font-bold text-sm text-[#1C3A2F]">{review.name}</p>
            <p className="text-xs text-[#1C3A2F]/65 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-[#C85A32]" />
              {review.suburb}
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] truncate max-w-[160px]">
            {review.product}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function Testimonials() {
  return (
    <section className="relative py-20 bg-[#E4EFE9]/45 overflow-hidden border-y border-[#1C3A2F]/8">
      <div className="max-w-7xl mx-auto px-6 md:px-12 mb-12 text-center">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#1C3A2F]/10 text-xs font-bold uppercase tracking-wider text-[#1C3A2F] mb-4">
          <Star className="w-3.5 h-3.5 fill-[#C85A32] text-[#C85A32]" />
          4.9★ Rated Across 3,500+ Australian Households
        </span>
        <h2 className="text-3xl md:text-5xl font-bold text-[#1C3A2F] mb-3">
          Loved in Kitchens from Newtown to Fremantle
        </h2>
        <p className="text-base md:text-lg text-[#1C3A2F]/75 max-w-2xl mx-auto">
          Dispatched fast from our Thornleigh NSW and Holmview QLD warehouses with carbon-neutral Australia Post delivery.
        </p>
      </div>

      <div className="relative flex overflow-hidden group">
        <div className="absolute top-0 bottom-0 left-0 w-12 md:w-28 z-20 bg-gradient-to-r from-[#F9F8F4] to-transparent pointer-events-none" />
        <div className="absolute top-0 bottom-0 right-0 w-12 md:w-28 z-20 bg-gradient-to-l from-[#F9F8F4] to-transparent pointer-events-none" />

        <div className="flex w-max animate-infinite-scroll group-hover:[animation-play-state:paused]">
          {[...AUSSIE_REVIEWS, ...AUSSIE_REVIEWS].map((review, idx) => (
            <ReviewCard key={idx} review={review} />
          ))}
        </div>
      </div>

      <div className="mt-12 text-center">
        <Link
          href="/products/shop?path=personal"
          className="inline-flex items-center justify-center px-8 py-3.5 rounded-full bg-[#1C3A2F] hover:bg-[#C85A32] text-white font-bold text-sm transition-colors shadow-sm"
        >
          Shop Australian Best Sellers
        </Link>
      </div>
    </section>
  );
}
