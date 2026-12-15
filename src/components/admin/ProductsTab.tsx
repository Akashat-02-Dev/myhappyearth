// src/components/admin/ProductsTab.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { Product } from "@/data/shopData";
import {
  Edit2,
  Trash2,
  Plus,
  X,
  Loader2,
  Link as LinkIcon,
  Search,
  Upload,
  RefreshCw,
  Database,
} from "lucide-react";
import { uploadAdminImage } from "./uploadAdminImage";

interface AdminProduct extends Product {
  slug?: string;
  legacyFirebaseId?: string;
  source?: "supabase" | "fallback";
}

const STANDARD_SIZES: string[] = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "3XL",
  "One Size",
];

const getSafeUrl = (url: string | null | undefined) => {
  if (!url || url.trim() === "") return "/products/organic-living.jpg";
  const formattedUrl = url.trim();
  if (formattedUrl.startsWith("https://") || formattedUrl.startsWith("http://") || formattedUrl.startsWith("/")) {
    return formattedUrl;
  }
  const fileName = formattedUrl.split("/").pop();
  return `/products/${fileName}`;
};

export default function ProductsTab({
  onUnauthorized,
}: {
  onUnauthorized?: () => void;
}) {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [catalogSource, setCatalogSource] = useState<"supabase" | "fallback">(
    "supabase"
  );
  const [categories, setCategories] = useState<string[]>([]);
  const [materials, setMaterials] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(
    null
  );
  const [formData, setFormData] = useState<Partial<AdminProduct>>({});
  const [imageUrls, setImageUrls] = useState<string[]>(["", "", ""]);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsRes, productsRes] = await Promise.all([
        fetch("/api/admin/settings", { credentials: "include" }),
        fetch("/api/admin/products", { credentials: "include" }),
      ]);
      if (settingsRes.status === 401 || productsRes.status === 401) {
        onUnauthorized?.();
        return;
      }
      const [settingsJson, productsJson] = await Promise.all([
        settingsRes.json(),
        productsRes.json(),
      ]);
      setCategories(settingsJson.settings?.categories || []);
      setMaterials(settingsJson.settings?.materials || []);
      setProducts(productsJson.products || []);
      if (productsJson.source === "supabase" || productsJson.source === "fallback") {
        setCatalogSource(productsJson.source);
      }
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [settingsRes, productsRes] = await Promise.all([
          fetch("/api/admin/settings", { credentials: "include" }),
          fetch("/api/admin/products", { credentials: "include" }),
        ]);
        if (cancelled) return;
        if (settingsRes.status === 401 || productsRes.status === 401) {
          onUnauthorized?.();
          return;
        }
        const [settingsJson, productsJson] = await Promise.all([
          settingsRes.json(),
          productsRes.json(),
        ]);
        if (cancelled) return;
        setCategories(settingsJson.settings?.categories || []);
        setMaterials(settingsJson.settings?.materials || []);
        setProducts(productsJson.products || []);
        if (productsJson.source === "supabase" || productsJson.source === "fallback") {
          setCatalogSource(productsJson.source);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onUnauthorized]);

  const handleDelete = async (id: string | undefined) => {
    if (!id) return;
    if (!window.confirm("Delete this product permanently?")) return;

    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.status === 401) {
      onUnauthorized?.();
      return;
    }
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const openModal = (product: AdminProduct | null = null) => {
    setEditingProduct(product);
    setUploadError(null);

    const initialMaterials = product?.materials?.length
      ? product.materials
      : product?.material
        ? [product.material]
        : [];
    const initialCategories = product?.categories?.length
      ? product.categories
      : product?.category
        ? [product.category]
        : [];
    const initialSizes = product?.sizes || [];

    setFormData(
      product
        ? {
            ...product,
            materials: initialMaterials,
            categories: initialCategories,
            sizes: initialSizes,
          }
        : {
            name: "",
            description: "",
            price: "",
            rating: 5,
            imageUrl: "",
            badge: "",
            category: "",
            categories: [],
            material: "",
            materials: [],
            sizes: [],
            stock: "",
          }
    );

    if (product) {
      const existingUrls = product.imageUrls
        ? [...product.imageUrls]
        : [product.imageUrl || "", "", ""];
      while (existingUrls.length < 3) existingUrls.push("");
      setImageUrls(existingUrls.slice(0, 3));
    } else {
      setImageUrls(["", "", ""]);
    }
    setIsModalOpen(true);
  };

  const handleUrlChange = (index: number, url: string) => {
    const newUrls = [...imageUrls];
    newUrls[index] = url;
    setImageUrls(newUrls);
  };

  const handleFileUpload = async (index: number, file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploadingIndex(index);
    try {
      const uploadedUrl = await uploadAdminImage(file, "products", onUnauthorized);
      if (uploadedUrl) {
        handleUrlChange(index, uploadedUrl);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Failed to upload product image."
      );
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleSyncToSupabase = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    setSyncError(null);
    try {
      const res = await fetch("/api/admin/seed", {
        method: "POST",
        credentials: "include",
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Sync failed");
      }
      const s = data.summary;
      setSyncMessage(
        `Synced ${s.seedProductsUpserted} seed + ${s.firebaseProductsMigrated} Firebase products (${s.variantsUpserted} variants), ${s.categoriesUpserted} categories, and ${s.blogsUpserted} blogs to Supabase.`
      );
      await fetchData();
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : "Error syncing catalog to Supabase."
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const toggleArrayItem = (
    key: "materials" | "sizes" | "categories",
    item: string
  ) => {
    const current = formData[key] || [];
    setFormData({
      ...formData,
      [key]: current.includes(item)
        ? current.filter((i) => i !== item)
        : [...current, item],
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const cleanedUrls = imageUrls.filter((url) => url.trim() !== "");
      const payload = {
        ...formData,
        id: editingProduct?.id,
        slug: editingProduct?.slug,
        legacyFirebaseId: editingProduct?.legacyFirebaseId,
        imageUrls: cleanedUrls,
        imageUrl: cleanedUrls[0] || "",
        material: formData.materials?.[0] || "",
        category: formData.categories?.[0] || "",
      };

      const res = await fetch("/api/admin/products", {
        method: editingProduct?.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error("Failed to save product");

      await fetchData();
      setIsModalOpen(false);
    } catch {
      alert("Error saving product to database.");
    } finally {
      setIsSaving(false);
    }
  };

  const filteredProducts = products.filter((product) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const catSearch =
      product.categories?.join(" ").toLowerCase() ||
      product.category?.toLowerCase() ||
      "";
    return (
      product.name?.toLowerCase().includes(q) ||
      catSearch.includes(q) ||
      product.description?.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1C3A2F]" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-extrabold text-[#1C3A2F]">
            Product Inventory ({filteredProducts.length})
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
              catalogSource === "supabase"
                ? "bg-[#E4EFE9] text-[#1C3A2F]"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            {catalogSource === "supabase"
              ? "Live Supabase DB"
              : "Fallback / Unsynced"}
          </span>
        </div>
        <div className="flex flex-col sm:flex-row items-center w-full md:w-auto gap-3">
          <div className="relative w-full sm:w-56 lg:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1C3A2F]/45" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-[#1C3A2F]/15 rounded-full text-sm outline-none focus:border-[#1C3A2F] bg-white"
            />
          </div>
          <button
            type="button"
            disabled={isSyncing}
            onClick={handleSyncToSupabase}
            className="flex items-center gap-2 bg-[#E4EFE9] hover:bg-[#1C3A2F] hover:text-white text-[#1C3A2F] px-4 py-2.5 rounded-full font-bold text-sm transition shrink-0 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
            {isSyncing ? "Syncing..." : "Sync to Supabase"}
          </button>
          <button
            type="button"
            onClick={() => openModal()}
            className="flex items-center gap-2 bg-[#C85A32] hover:bg-[#B04A25] text-white px-5 py-2.5 rounded-full font-bold text-sm transition shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {catalogSource === "fallback" && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>
            These products are currently served from fallback seed/Firebase data and are not yet stored in your Supabase <code>products</code> table. Click <strong>Sync to Supabase</strong> to populate the database.
          </span>
        </div>
      )}

      {syncMessage && (
        <div className="p-4 rounded-2xl bg-[#E4EFE9] border border-[#1C3A2F]/15 text-[#1C3A2F] text-xs sm:text-sm font-medium">
          {syncMessage}
        </div>
      )}

      {syncError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium">
          {syncError}
        </div>
      )}

      <div className="bg-white rounded-3xl shadow-xs border border-[#1C3A2F]/10 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead>
            <tr className="bg-[#F9F8F4] text-[#1C3A2F]/65 border-b border-[#1C3A2F]/10 text-xs uppercase">
              <th className="p-4 font-bold">Product Info</th>
              <th className="p-4 font-bold">Categories</th>
              <th className="p-4 font-bold">Materials</th>
              <th className="p-4 font-bold">Price</th>
              <th className="p-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((product: Product) => {
              const activeMaterials = product.materials?.length
                ? product.materials
                : product.material
                  ? [product.material]
                  : [];
              const activeCategories = product.categories?.length
                ? product.categories
                : product.category
                  ? [product.category]
                  : [];
              const primaryImage =
                (product.imageUrls && product.imageUrls[0]) || product.imageUrl;
              const safeTableImage = getSafeUrl(primaryImage);

              return (
                <tr
                  key={product.id}
                  className="border-b border-[#1C3A2F]/6 hover:bg-[#F9F8F4]/60"
                >
                  <td className="p-4 flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-[#F9F8F4] overflow-hidden flex-shrink-0 border border-[#1C3A2F]/10">
                      <img
                        src={safeTableImage}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <div className="font-bold text-[#1C3A2F]">{product.name}</div>
                      <div className="text-xs text-[#1C3A2F]/60 truncate max-w-[200px]">
                        {product.description}
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                      {activeCategories.map((c) => (
                        <span
                          key={c}
                          className="bg-[#E4EFE9] text-[#1C3A2F] px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                      {activeMaterials.map((m) => (
                        <span
                          key={m}
                          className="bg-[#F9F8F4] border border-[#1C3A2F]/10 text-[#1C3A2F] px-2 py-0.5 rounded-md text-[10px] font-bold"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-4 font-bold text-sm tabular-nums text-[#1C3A2F]">
                    {product.price}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => openModal(product)}
                      className="p-2 text-[#1C3A2F] hover:bg-[#E4EFE9] rounded-xl cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(product.id)}
                      className="p-2 text-[#C85A32] hover:bg-red-50 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-[#1C3A2F]/45 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-[#1C3A2F]/10">
            <div className="p-6 border-b border-[#1C3A2F]/10 flex justify-between items-center bg-[#F9F8F4]">
              <h2 className="text-xl font-extrabold text-[#1C3A2F]">
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-[#1C3A2F]/60 hover:text-[#C85A32] rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/70 mb-2">
                  Product Images (Upload to Supabase Storage, HTTPS URL, or /products/...)
                </label>
                {uploadError && (
                  <p className="text-xs font-semibold text-red-600 mb-2">
                    {uploadError}
                  </p>
                )}
                <div className="flex flex-col gap-3">
                  {[0, 1, 2].map((index) => (
                    <div
                      key={index}
                      className="flex gap-3 items-center bg-[#F9F8F4] p-2.5 rounded-2xl border border-[#1C3A2F]/10"
                    >
                      <div className="flex flex-col flex-grow relative">
                        <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1C3A2F]/45 pointer-events-none" />
                        <input
                          type="text"
                          placeholder={`Image ${index + 1} URL or Path`}
                          value={imageUrls[index]}
                          onChange={(e) => handleUrlChange(index, e.target.value)}
                          className="w-full pl-9 pr-3 py-2 border border-[#1C3A2F]/15 rounded-xl text-sm outline-none focus:border-[#1C3A2F] bg-white"
                        />
                      </div>
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#1C3A2F]/15 text-xs font-bold text-[#1C3A2F] hover:bg-[#E4EFE9] cursor-pointer shrink-0">
                        {uploadingIndex === index ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        {uploadingIndex === index ? "Uploading..." : "Upload"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          disabled={uploadingIndex !== null}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            void handleFileUpload(index, file);
                          }}
                          className="sr-only"
                        />
                      </label>
                      <div className="w-11 h-11 rounded-xl bg-white overflow-hidden flex-shrink-0 border border-[#1C3A2F]/10">
                        <img
                          src={getSafeUrl(imageUrls[index])}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-1">
                  Product Name
                </label>
                <input
                  required
                  type="text"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-1">
                  Price (e.g. AUD 24.95)
                </label>
                <input
                  required
                  type="text"
                  value={formData.price || ""}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-2">
                  Categories
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat: string) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => toggleArrayItem("categories", cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                        formData.categories?.includes(cat)
                          ? "bg-[#1C3A2F] text-white border-[#1C3A2F]"
                          : "bg-white border-[#1C3A2F]/15 text-[#1C3A2F]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-2">
                  Materials
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {materials.map((mat: string) => (
                    <button
                      type="button"
                      key={mat}
                      onClick={() => toggleArrayItem("materials", mat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                        formData.materials?.includes(mat)
                          ? "bg-[#1C3A2F] text-white border-[#1C3A2F]"
                          : "bg-white border-[#1C3A2F]/15 text-[#1C3A2F]"
                      }`}
                    >
                      {mat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-2">
                  Available Sizes
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {STANDARD_SIZES.map((size: string) => (
                    <button
                      type="button"
                      key={size}
                      onClick={() => toggleArrayItem("sizes", size)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                        formData.sizes?.includes(size)
                          ? "bg-[#C85A32] text-white border-[#C85A32]"
                          : "bg-white border-[#1C3A2F]/15 text-[#1C3A2F]"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-1">
                  Stock Amount
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="Unlimited"
                  value={formData.stock || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      stock: e.target.value ? parseInt(e.target.value, 10) : "",
                    })
                  }
                  className="w-full border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-1">
                  Badge Label
                </label>
                <input
                  type="text"
                  placeholder="e.g., Most Popular"
                  value={formData.badge || ""}
                  onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                  className="w-full border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-[#1C3A2F]/70 mb-1">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.description || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full border border-[#1C3A2F]/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1C3A2F]"
                />
              </div>

              <div className="md:col-span-2 flex justify-end gap-3 mt-2 border-t pt-4 border-[#1C3A2F]/10">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-full text-sm font-bold text-[#1C3A2F]/70 hover:bg-[#F9F8F4] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-full text-sm font-bold text-white bg-[#C85A32] hover:bg-[#B04A25] disabled:opacity-70 cursor-pointer"
                >
                  {isSaving ? "Saving..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
