// src/components/admin/AdminDashboard.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  LogOut,
  Package,
  Settings,
  FileText,
  Truck,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import ProductsTab from "./ProductsTab";
import SettingsTab from "./SettingsTab";
import BlogTab from "./BlogTab";
import FulfillmentTab from "./FulfillmentTab";

export default function AdminDashboard({
  adminUsername = "admin",
  onLogout,
}: {
  adminUsername?: string;
  onLogout: () => void;
}) {
  const [activeTab, setActiveTab] = useState<
    "fulfillment" | "products" | "blogs" | "settings"
  >("fulfillment");

  return (
    <div className="min-h-screen bg-[#F9F8F4] text-[#1C3A2F] p-5 md:p-8">
      <div className="max-w-7xl mx-auto flex flex-col gap-7">
        {/* Executive Header */}
        <div className="p-6 rounded-3xl bg-white border border-[#1C3A2F]/10 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Signed in as {adminUsername} (HttpOnly Session)
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#1C3A2F]">
              My Happy Earth Operations Portal
            </h1>
            <p className="text-[#1C3A2F]/70 mt-0.5 text-sm">
              Australian order fulfillment, Sydney/Brisbane warehouse stock, catalog, and content.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/products/shop?path=personal"
              className="flex items-center gap-1.5 bg-[#E4EFE9] text-[#1C3A2F] px-4 py-2.5 rounded-full font-bold text-xs sm:text-sm hover:bg-[#1C3A2F] hover:text-white transition"
            >
              <ExternalLink className="w-4 h-4" /> Storefront
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-2 bg-white border border-[#1C3A2F]/15 text-[#1C3A2F] px-5 py-2.5 rounded-full font-bold text-xs sm:text-sm hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 bg-white p-1.5 rounded-2xl border border-[#1C3A2F]/10 overflow-x-auto w-fit max-w-full">
          {[
            { id: "fulfillment" as const, label: "Orders & Fulfillment", icon: Truck },
            { id: "products" as const, label: "Inventory", icon: Package },
            { id: "blogs" as const, label: "Journal Manager", icon: FileText },
            { id: "settings" as const, label: "Attributes", icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center whitespace-nowrap gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1C3A2F] text-white shadow-xs"
                    : "text-[#1C3A2F]/70 hover:text-[#1C3A2F] hover:bg-[#F9F8F4]"
                }`}
              >
                <Icon className="w-4 h-4" /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* Active Tab */}
        <div>
          {activeTab === "fulfillment" && <FulfillmentTab onUnauthorized={onLogout} />}
          {activeTab === "products" && <ProductsTab onUnauthorized={onLogout} />}
          {activeTab === "blogs" && <BlogTab onUnauthorized={onLogout} />}
          {activeTab === "settings" && <SettingsTab onUnauthorized={onLogout} />}
        </div>
      </div>
    </div>
  );
}
