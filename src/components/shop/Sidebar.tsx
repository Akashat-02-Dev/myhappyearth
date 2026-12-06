// src/components/shop/Sidebar.tsx
"use client";

import React from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";

export interface SidebarProps {
  sortOption: string;
  setSortOption: (val: string) => void;
  maxPrice: number;
  setMaxPrice: (val: number) => void;
  selectedRoom: string;
  setSelectedRoom: (val: string) => void;
  selectedMaterials: string[];
  setSelectedMaterials: (val: string[]) => void;
  availableMaterials: string[];
  selectedCerts: string[];
  setSelectedCerts: (val: string[]) => void;
  availableCerts: string[];
}

const ROOM_OPTIONS = ["All", "Kitchen", "Bathroom", "On-the-Go"];

export default function Sidebar({
  sortOption,
  setSortOption,
  maxPrice,
  setMaxPrice,
  selectedRoom,
  setSelectedRoom,
  selectedMaterials,
  setSelectedMaterials,
  availableMaterials,
  selectedCerts,
  setSelectedCerts,
  availableCerts,
}: SidebarProps) {
  const toggleItem = (
    list: string[],
    setter: (next: string[]) => void,
    item: string
  ) => {
    if (list.includes(item)) {
      setter(list.filter((v) => v !== item));
    } else {
      setter([...list, item]);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Sort */}
      <div className="relative">
        <select
          value={sortOption}
          onChange={(e) => setSortOption(e.target.value)}
          className="w-full bg-white border border-[#1C3A2F]/12 px-5 py-3.5 rounded-2xl font-semibold text-sm text-[#1C3A2F] focus:ring-2 focus:ring-[#1C3A2F] outline-none appearance-none shadow-xs cursor-pointer"
          aria-label="Sort products"
        >
          <option value="best_seller">Best Sellers First</option>
          <option value="price_low">Price: Low to High (AUD)</option>
          <option value="price_high">Price: High to Low (AUD)</option>
          <option value="alphabetical">Alphabetical (A–Z)</option>
        </select>
        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[#1C3A2F]/60 w-4 h-4 pointer-events-none" />
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-xs border border-[#1C3A2F]/8 flex flex-col gap-6">
        {/* Room Focus */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/70">
            Room Focus
          </h3>
          <div className="flex flex-wrap gap-2">
            {ROOM_OPTIONS.map((room) => (
              <button
                key={room}
                type="button"
                onClick={() => setSelectedRoom(room)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  selectedRoom === room
                    ? "bg-[#1C3A2F] text-white"
                    : "bg-[#F9F8F4] text-[#1C3A2F] hover:bg-[#E4EFE9]"
                }`}
              >
                {room}
              </button>
            ))}
          </div>
        </div>

        <div className="h-px bg-[#1C3A2F]/8" />

        {/* Max Price */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/70">
            <span>Max Price</span>
            <span className="tabular-nums text-[#C85A32]">A${maxPrice}</span>
          </div>
          <input
            type="range"
            min={15}
            max={120}
            step={5}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="w-full accent-[#C85A32] cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-[#1C3A2F]/55 tabular-nums">
            <span>A$15</span>
            <span>A$120</span>
          </div>
        </div>

        <div className="h-px bg-[#1C3A2F]/8" />

        {/* Compostable & Material Certifications */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/70 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#1C3A2F]" />
            Verified Standard
          </h3>
          <div className="flex flex-wrap gap-2">
            {availableCerts.map((cert) => {
              const active = selectedCerts.includes(cert);
              return (
                <button
                  key={cert}
                  type="button"
                  onClick={() => toggleItem(selectedCerts, setSelectedCerts, cert)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1C3A2F] text-white border-[#1C3A2F]"
                      : "bg-[#E4EFE9]/60 text-[#1C3A2F] border-transparent hover:border-[#1C3A2F]/30"
                  }`}
                >
                  {cert}
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-px bg-[#1C3A2F]/8" />

        {/* Materials */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/70">
            Material
          </h3>
          <div className="flex flex-col gap-2.5 max-h-56 overflow-y-auto pr-1">
            {availableMaterials.map((mat) => (
              <label
                key={mat}
                className="flex items-center gap-2.5 cursor-pointer text-sm text-[#1C3A2F]/85 hover:text-[#1C3A2F]"
              >
                <input
                  type="checkbox"
                  checked={selectedMaterials.includes(mat)}
                  onChange={() =>
                    toggleItem(selectedMaterials, setSelectedMaterials, mat)
                  }
                  className="w-4 h-4 rounded accent-[#C85A32] cursor-pointer"
                />
                <span>{mat}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
