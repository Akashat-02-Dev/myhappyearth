// src/components/productDetails/DispatchCountdown.tsx
"use client";

import { useEffect, useState } from "react";
import { Clock, AlertTriangle, MapPin } from "lucide-react";

function computeCutoffCountdown(): string {
  // Compute time remaining until 2:00 PM Australia/Sydney time
  try {
    const now = new Date();
    const sydneyStr = now.toLocaleString("en-US", {
      timeZone: "Australia/Sydney",
      hour12: false,
    });
    const sydneyDate = new Date(sydneyStr);
    const cutoff = new Date(sydneyDate);
    cutoff.setHours(14, 0, 0, 0);

    if (sydneyDate >= cutoff) {
      cutoff.setDate(cutoff.getDate() + 1);
    }

    const diffMs = cutoff.getTime() - sydneyDate.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes.toString().padStart(2, "0")}m`;
  } catch {
    return "3h 14m";
  }
}

export default function DispatchCountdown({
  stockSydney,
  stockBrisbane,
  lowStockThreshold,
}: {
  stockSydney: number;
  stockBrisbane: number;
  lowStockThreshold: number;
}) {
  const [remaining, setRemaining] = useState("3h 14m");

  useEffect(() => {
    const initial = setTimeout(() => {
      setRemaining(computeCutoffCountdown());
    }, 0);
    const id = setInterval(() => {
      setRemaining(computeCutoffCountdown());
    }, 30000);
    return () => {
      clearTimeout(initial);
      clearInterval(id);
    };
  }, []);

  const showSydLow = stockSydney > 0 && stockSydney <= lowStockThreshold;
  const showBneLow = stockBrisbane > 0 && stockBrisbane <= lowStockThreshold;

  return (
    <div className="space-y-2">
      <div className="p-3.5 rounded-2xl bg-[#E4EFE9]/75 border border-[#1C3A2F]/10 flex items-center gap-3 text-xs sm:text-sm">
        <Clock className="w-4 h-4 text-[#1C3A2F] shrink-0" />
        <div>
          Order within{" "}
          <strong className="tabular-nums text-[#C85A32]">{remaining}</strong> for
          same-day dispatch from our{" "}
          <strong>Sydney NSW</strong> or <strong>Brisbane QLD</strong> warehouse.
        </div>
      </div>

      {(showSydLow || showBneLow) && (
        <div className="px-3.5 py-2 rounded-xl bg-[#D97706]/10 border border-[#D97706]/30 text-[#B45309] text-xs font-bold flex items-center gap-2 tabular-nums">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {showSydLow
              ? `Only ${stockSydney} left in Sydney (Thornleigh NSW 2120) warehouse`
              : `Only ${stockBrisbane} left in Brisbane (Holmview QLD 4207) warehouse`}
          </span>
        </div>
      )}

      <div className="flex flex-wrap gap-3 text-[11px] text-[#1C3A2F]/65 px-1">
        <span className="inline-flex items-center gap-1">
          <MapPin className="w-3 h-3 text-[#1C3A2F]" />
          Sydney NSW 2120: <strong className="tabular-nums">{stockSydney} in stock</strong>
        </span>
        <span>•</span>
        <span className="inline-flex items-center gap-1">
          <MapPin className="w-3 h-3 text-[#1C3A2F]" />
          Brisbane QLD 4207: <strong className="tabular-nums">{stockBrisbane} in stock</strong>
        </span>
      </div>
    </div>
  );
}
