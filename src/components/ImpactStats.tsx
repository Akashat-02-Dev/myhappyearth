// src/components/ImpactStats.tsx
import Link from "next/link";
import { ShieldCheck, FileCheck2, Truck, Recycle } from "lucide-react";

const VERIFIED_PILLARS = [
  {
    metric: "AS 5810 / AS 4736",
    title: "Certified Compostable",
    description:
      "Compostable liners and natural fibres verified to Australian home (AS 5810) or commercial FOGO (AS 4736) standards—never vague 'oxo-degradable' claims.",
    icon: ShieldCheck,
  },
  {
    metric: "100% Plastic-Free",
    title: "Parcel Packaging",
    description:
      "Every parcel leaves our warehouses in FSC-certified recycled kraft cartons sealed with water-activated paper tape—zero bubble wrap or poly satchels.",
    icon: Recycle,
  },
  {
    metric: "NSW 2120 & QLD 4207",
    title: "Local Dual Dispatch",
    description:
      "Orders automatically route to our Thornleigh (Sydney) or Holmview (Brisbane) hub to cut domestic freight distances and support same-day dispatch.",
    icon: Truck,
  },
  {
    metric: "100% Disclosed",
    title: "Material Breakdown",
    description:
      "Every product page publishes exact material composition, supplier certification scope, and end-of-life council bin instructions.",
    icon: FileCheck2,
  },
];

export default function ImpactStats() {
  return (
    <section className="py-20 px-6 md:px-12 bg-[#F9F8F4] border-t border-[#1C3A2F]/8">
      <div className="max-w-7xl mx-auto flex flex-col items-center">
        <span className="px-3.5 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-xs font-bold uppercase tracking-wider mb-4">
          ACCC-Aligned Material Transparency
        </span>
        <h2 className="text-3xl md:text-5xl font-extrabold text-center text-[#1C3A2F] mb-4 leading-tight max-w-3xl">
          Every claim backed by standards, never guesswork.
        </h2>
        <p className="text-sm md:text-base text-[#1C3A2F]/75 text-center max-w-2xl mb-12">
          We replace broad marketing slogans with clear material specifications, independent Australian composting certifications, and transparent local dispatch.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12 w-full">
          {VERIFIED_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col items-start text-left p-7 bg-white rounded-3xl shadow-xs border border-[#1C3A2F]/8 hover:shadow-md transition-shadow"
              >
                <div className="p-3 rounded-2xl bg-[#E4EFE9] text-[#1C3A2F] mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#C85A32] mb-1">
                  {item.metric}
                </span>
                <h3 className="text-lg font-bold text-[#1C3A2F] mb-2">
                  {item.title}
                </h3>
                <p className="text-[#1C3A2F]/75 text-sm leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        <Link
          href="/our-impact"
          className="bg-[#1C3A2F] hover:bg-[#C85A32] text-white px-8 py-3.5 rounded-full font-bold text-sm transition-colors shadow-sm"
        >
          Read Our Material &amp; Impact Methodology
        </Link>
      </div>
    </section>
  );
}
