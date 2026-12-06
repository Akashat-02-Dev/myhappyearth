// src/components/productDetails/SustainableProof.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck, FileText, ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import type { EcoCertification } from "@/types/commerce";

interface SustainableProofProps {
  certifications: EcoCertification[];
  materialBreakdown: string;
  plasticItemsReplacedEst: number;
}

export default function SustainableProof({
  certifications,
  materialBreakdown,
  plasticItemsReplacedEst,
}: SustainableProofProps) {
  const [showCertModal, setShowCertModal] = useState(false);

  return (
    <div className="rounded-3xl bg-white border border-[#1C3A2F]/10 p-6 space-y-4 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1C3A2F] bg-[#E4EFE9] px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            ACCC-Aligned Material Disclosure
          </span>
          <h2 className="text-lg font-extrabold text-[#1C3A2F] mt-2">
            Verified Composition &amp; End-of-Life Standard
          </h2>
        </div>
      </div>

      {/* Certification Pills */}
      {certifications.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {certifications.map((cert) => (
            <div
              key={cert.code}
              className="px-3.5 py-2 rounded-2xl bg-[#E4EFE9]/75 border border-[#1C3A2F]/10 text-xs"
            >
              <span className="font-extrabold text-[#1C3A2F]">{cert.code}</span>
              <span className="text-[#1C3A2F]/80"> — {cert.label}</span>
              {cert.standardBody && (
                <p className="text-[11px] text-[#1C3A2F]/60 mt-0.5">
                  Basis: {cert.standardBody}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Exact Material Breakdown */}
      <div className="text-sm text-[#1C3A2F]/85 leading-relaxed bg-[#F9F8F4] p-4 rounded-2xl border border-[#1C3A2F]/8">
        <p className="font-bold text-xs uppercase tracking-wider text-[#1C3A2F]/65 mb-1">
          Material &amp; Supplier Basis
        </p>
        <p>{materialBreakdown}</p>
      </div>

      {/* Substantiated Swap Estimate */}
      <p className="text-xs text-[#1C3A2F]/70 leading-relaxed">
        <strong>Swap basis:</strong> Estimated replacement of ~
        <span className="tabular-nums font-semibold">{plasticItemsReplacedEst}</span>{" "}
        conventional single-use items per unit/pack over typical household use (compared against equivalent virgin polypropylene/polyethylene disposables).
      </p>

      {/* Expandable Certificate & Disposal Sheet */}
      <div className="pt-2 border-t border-[#1C3A2F]/8 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setShowCertModal((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C3A2F] hover:text-[#C85A32] transition-colors cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          Supplier Compliance &amp; Disposal Spec Sheet
          {showCertModal ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        <Link
          href="/our-impact"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#C85A32] hover:underline"
        >
          Full methodology <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      {showCertModal && (
        <div className="p-4 rounded-2xl bg-[#E4EFE9]/45 border border-[#1C3A2F]/12 text-xs text-[#1C3A2F]/85 space-y-2">
          <p className="font-bold">Australian End-of-Life &amp; Council Guidance:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>
              Items marked <strong>AS 5810</strong> are verified for Australian home compost bins (typically disintegrating within 180 days under active conditions).
            </li>
            <li>
              Items marked <strong>AS 4736</strong> are verified for council FOGO green bins and commercial composting facilities.
            </li>
            <li>
              All outer cartons and sleeves are kerbside recyclable in Australian yellow bins.
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
