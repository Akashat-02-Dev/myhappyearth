// src/components/enquiry/EnquiryInfo.tsx
import React from "react";
import Link from "next/link";
import { Mail, Phone, Clock, MapPin } from "lucide-react";

export default function EnquiryInfo() {
  return (
    <div className="bg-[#1C3A2F] text-[#F9F8F4] rounded-[2rem] p-8 md:p-12 flex flex-col h-full shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-[#E4EFE9]/10 blur-3xl rounded-full -translate-y-1/2 translate-x-1/3" />

      <div className="relative z-10 flex flex-col h-full">
        <span className="inline-block w-fit px-3 py-1 rounded-full bg-white/10 text-[#E4EFE9] text-xs font-bold uppercase tracking-wider mb-4">
          Earth at Scale (B2B)
        </span>
        <h2 className="text-3xl md:text-4xl font-extrabold mb-3">Get in Touch</h2>
        <p className="text-[#F9F8F4]/80 text-sm md:text-base leading-relaxed mb-10 max-w-md">
          Request custom hospitality bundles, wholesale pricing, or custom-branded eco essentials for your Australian business.
        </p>

        <div className="flex flex-col gap-6 flex-grow text-sm">
          <div className="flex items-start gap-4">
            <div className="p-2.5 bg-white/10 rounded-xl"><Mail className="w-5 h-5 text-[#E4EFE9]" /></div>
            <div>
              <p className="text-[#E4EFE9]/70 text-xs font-bold tracking-wider uppercase mb-0.5">Email Us</p>
              <a href="mailto:hello@myhappyearth.com.au" className="font-semibold hover:underline">
                hello@myhappyearth.com.au
              </a>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-2.5 bg-white/10 rounded-xl"><Phone className="w-5 h-5 text-[#E4EFE9]" /></div>
            <div>
              <p className="text-[#E4EFE9]/70 text-xs font-bold tracking-wider uppercase mb-0.5">Call Us</p>
              <a href="tel:+61469746076" className="font-semibold tabular-nums hover:underline">
                +61 (0)469 746 076
              </a>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-2.5 bg-white/10 rounded-xl"><MapPin className="w-5 h-5 text-[#E4EFE9]" /></div>
            <div>
              <p className="text-[#E4EFE9]/70 text-xs font-bold tracking-wider uppercase mb-0.5">Australian Warehouses</p>
              <p className="font-medium leading-snug">
                Thornleigh NSW 2120 &amp; Holmview QLD 4207
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-2.5 bg-white/10 rounded-xl"><Clock className="w-5 h-5 text-[#E4EFE9]" /></div>
            <div>
              <p className="text-[#E4EFE9]/70 text-xs font-bold tracking-wider uppercase mb-0.5">Response Time</p>
              <p className="font-medium">Within 8 business hours</p>
            </div>
          </div>
        </div>

        <div className="pt-8 mt-8 border-t border-white/10">
          <Link
            href="/products/commercial"
            className="text-xs font-bold text-[#E4EFE9] hover:underline"
          >
            ← Back to Commercial Bundles
          </Link>
        </div>
      </div>
    </div>
  );
}
