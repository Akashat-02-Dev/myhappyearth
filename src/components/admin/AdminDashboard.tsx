// src/components/admin/AdminDashboard.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LogOut, Package, Settings, FileText, Truck, ExternalLink } from "lucide-react";
import ProductsTab from "./ProductsTab";
import SettingsTab from "./SettingsTab";
import BlogTab from "./BlogTab";
import FulfillmentTab from "./FulfillmentTab";

export default function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [activeTab, setActiveTab] = useState<
    "fulfillment" | "products" | "blogs" | "settings"
  >("fulfillment");

  return (
    <div className="min-h-screen bg-[#F9F8F4] text-[#1C3A2F] p-6 md:p-8">
      <div className="max-w-7xl mx-auto flex flex-col gap-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-[#1C3A2F]">
              Admin Portal
            </h1>
            <p className="text-[#1C3A2F]/70 mt-1 text-sm">
              Manage Australian fulfillment, Sydney/Brisbane inventory, bundles, reviews &amp; content.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/products/shop?path=personal"
              className="flex items-center gap-1.5 bg-[#E4EFE9] text-[#1C3A2F] px-4 py-2.5 rounded-full font-semibold text-sm hover:bg-[#1C3A2F] hover:text-white transition"
            >
              <ExternalLink className="w-4 h-4" /> Storefront
            </Link>
            <button
              onClick={onLogout}
              className="flex items-center gap-2 bg-white border border-[#1C3A2F]/15 text-[#1C3A2F] px-5 py-2.5 rounded-full font-semibold text-sm hover:bg-[#E4EFE9] transition shadow-xs cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-4 border-b border-[#1C3A2F]/12 pb-px overflow-x-auto">
          <button
            onClick={() => setActiveTab("fulfillment")}
            className={`flex items-center whitespace-nowrap gap-2 px-5 py-3 font-bold text-sm md:text-base transition-colors border-b-2 cursor-pointer ${
              activeTab === "fulfillment"
                ? "border-[#C85A32] text-[#C85A32]"
                : "border-transparent text-[#1C3A2F]/65 hover:text-[#1C3A2F]"
            }`}
          >
            <Truck className="w-4 h-4" /> Orders &amp; Fulfillment
          </button>

          <button
            onClick={() => setActiveTab("products")}
            className={`flex items-center whitespace-nowrap gap-2 px-5 py-3 font-bold text-sm md:text-base transition-colors border-b-2 cursor-pointer ${
              activeTab === "products"
                ? "border-[#C85A32] text-[#C85A32]"
                : "border-transparent text-[#1C3A2F]/65 hover:text-[#1C3A2F]"
            }`}
          >
            <Package className="w-4 h-4" /> Inventory
          </button>

          <button
            onClick={() => setActiveTab("blogs")}
            className={`flex items-center whitespace-nowrap gap-2 px-5 py-3 font-bold text-sm md:text-base transition-colors border-b-2 cursor-pointer ${
              activeTab === "blogs"
                ? "border-[#C85A32] text-[#C85A32]"
                : "border-transparent text-[#1C3A2F]/65 hover:text-[#1C3A2F]"
            }`}
          >
            <FileText className="w-4 h-4" /> Blog Manager
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            className={`flex items-center whitespace-nowrap gap-2 px-5 py-3 font-bold text-sm md:text-base transition-colors border-b-2 cursor-pointer ${
              activeTab === "settings"
                ? "border-[#C85A32] text-[#C85A32]"
                : "border-transparent text-[#1C3A2F]/65 hover:text-[#1C3A2F]"
            }`}
          >
            <Settings className="w-4 h-4" /> Attributes Settings
          </button>
        </div>

        {/* Render Active Tab */}
        <div className="pt-2">
          {activeTab === "fulfillment" && <FulfillmentTab />}
          {activeTab === "products" && <ProductsTab />}
          {activeTab === "blogs" && <BlogTab />}
          {activeTab === "settings" && <SettingsTab />}
        </div>
      </div>
    </div>
  );
}
