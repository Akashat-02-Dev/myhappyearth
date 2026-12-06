// src/components/admin/SettingsTab.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { ShopSettings } from "@/data/settingsData";
import { Plus, X, Layers, Tag, Loader2 } from "lucide-react";

export default function SettingsTab({
  onUnauthorized,
}: {
  onUnauthorized?: () => void;
}) {
  const [settings, setSettings] = useState<ShopSettings>({
    categories: [],
    materials: [],
  });
  const [loading, setLoading] = useState(true);
  const [newCategory, setNewCategory] = useState("");
  const [newMaterial, setNewMaterial] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings", { credentials: "include" })
      .then((res) => {
        if (res.status === 401) {
          onUnauthorized?.();
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data?.settings) setSettings(data.settings);
      })
      .finally(() => setLoading(false));
  }, [onUnauthorized]);

  const persistSettings = useCallback(
    async (next: ShopSettings) => {
      setSettings(next);
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(next),
      });
      if (res.status === 401) onUnauthorized?.();
    },
    [onUnauthorized]
  );

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCategory.trim();
    if (!clean || settings.categories.includes(clean)) return;
    setNewCategory("");
    await persistSettings({
      ...settings,
      categories: [...settings.categories, clean],
    });
  };

  const handleRemoveCategory = async (cat: string) => {
    await persistSettings({
      ...settings,
      categories: settings.categories.filter((c) => c !== cat),
    });
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMaterial.trim();
    if (!clean || settings.materials.includes(clean)) return;
    setNewMaterial("");
    await persistSettings({
      ...settings,
      materials: [...settings.materials, clean],
    });
  };

  const handleRemoveMaterial = async (mat: string) => {
    await persistSettings({
      ...settings,
      materials: settings.materials.filter((m) => m !== mat),
    });
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#1C3A2F]" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white rounded-3xl shadow-xs border border-[#1C3A2F]/10 p-6 sm:p-8 flex flex-col">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-[#E4EFE9] rounded-2xl text-[#1C3A2F]">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#1C3A2F]">
              Product Categories
            </h2>
            <p className="text-xs text-[#1C3A2F]/65">
              Organize your B2C and Commercial navigation
            </p>
          </div>
        </div>

        <form onSubmit={handleAddCategory} className="flex gap-2 mb-6">
          <input
            type="text"
            placeholder="Add new category..."
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="flex-grow border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
          />
          <button
            type="submit"
            disabled={!newCategory.trim()}
            className="bg-[#C85A32] hover:bg-[#B04A25] text-white px-4 rounded-xl font-bold text-sm disabled:opacity-50 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {settings.categories.map((category) => (
            <div
              key={category}
              className="flex items-center gap-1.5 bg-[#F9F8F4] border border-[#1C3A2F]/12 text-[#1C3A2F] px-3.5 py-1.5 rounded-full text-xs font-bold"
            >
              {category}
              <button
                type="button"
                onClick={() => handleRemoveCategory(category)}
                className="text-[#1C3A2F]/50 hover:text-red-600 rounded-full p-0.5 cursor-pointer"
                title="Remove Category"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-xs border border-[#1C3A2F]/10 p-6 sm:p-8 flex flex-col">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-[#E4EFE9] rounded-2xl text-[#1C3A2F]">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#1C3A2F]">
              Product Materials
            </h2>
            <p className="text-xs text-[#1C3A2F]/65">
              Manage verified sustainable materials
            </p>
          </div>
        </div>

        <form onSubmit={handleAddMaterial} className="flex gap-2 mb-6">
          <input
            type="text"
            placeholder="Add new material..."
            value={newMaterial}
            onChange={(e) => setNewMaterial(e.target.value)}
            className="flex-grow border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
          />
          <button
            type="submit"
            disabled={!newMaterial.trim()}
            className="bg-[#C85A32] hover:bg-[#B04A25] text-white px-4 rounded-xl font-bold text-sm disabled:opacity-50 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {settings.materials.map((material) => (
            <div
              key={material}
              className="flex items-center gap-1.5 bg-[#F9F8F4] border border-[#1C3A2F]/12 text-[#1C3A2F] px-3.5 py-1.5 rounded-full text-xs font-bold"
            >
              {material}
              <button
                type="button"
                onClick={() => handleRemoveMaterial(material)}
                className="text-[#1C3A2F]/50 hover:text-red-600 rounded-full p-0.5 cursor-pointer"
                title="Remove Material"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
