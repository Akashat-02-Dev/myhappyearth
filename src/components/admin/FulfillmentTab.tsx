// src/components/admin/FulfillmentTab.tsx
"use client";

import React, { useEffect, useState } from "react";
import {
  Truck,
  AlertTriangle,
  CheckCircle2,
  Tag,
  MessageSquare,
  Loader2,
} from "lucide-react";
import { formatAudCents } from "@/lib/stripe";

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  customer: string;
  suburbState: string;
  warehouse: string;
  totalCents: number;
  status: string;
  trackingNumber: string;
}

interface AdminReviewRow {
  id: string;
  authorName: string;
  suburbState: string;
  rating: number;
  body: string;
  isApproved: boolean;
}

interface LowStockRow {
  sku: string;
  title?: string;
  stock_sydney: number;
  stock_brisbane: number;
  low_stock_threshold: number;
}

export default function FulfillmentTab({
  onUnauthorized,
}: {
  onUnauthorized?: () => void;
}) {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [lowStockAlerts, setLowStockAlerts] = useState<LowStockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/fulfillment", { credentials: "include" })
      .then((res) => {
        if (res.status === 401) {
          onUnauthorized?.();
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setOrders(data.orders || []);
        setReviews(data.reviews || []);
        setLowStockAlerts(data.lowStockAlerts || []);
      })
      .finally(() => setLoading(false));
  }, [onUnauthorized]);

  const updateTracking = async (id: string, trackingNumber: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id
          ? {
              ...o,
              trackingNumber,
              status: trackingNumber.trim() ? "shipped" : "packed",
            }
          : o
      )
    );
    setSavingId(id);
    try {
      const res = await fetch("/api/admin/fulfillment", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action: "update_tracking",
          id,
          trackingNumber,
        }),
      });
      if (res.status === 401) onUnauthorized?.();
    } finally {
      setSavingId(null);
    }
  };

  const toggleReviewApproved = async (id: string, currentApproved: boolean) => {
    const nextApproved = !currentApproved;
    setReviews((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isApproved: nextApproved } : r))
    );
    const res = await fetch("/api/admin/fulfillment", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        action: "toggle_review",
        id,
        isApproved: nextApproved,
      }),
    });
    if (res.status === 401) onUnauthorized?.();
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#1C3A2F]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Low Stock Alerts */}
      <div className="bg-white rounded-3xl border border-[#1C3A2F]/10 p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#1C3A2F] flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-[#D97706]" />
          Warehouse Low-Stock Alerts (Thornleigh NSW 2120 &amp; Holmview QLD 4207)
        </h2>
        {lowStockAlerts.length === 0 ? (
          <p className="text-sm text-[#1C3A2F]/65">All SKUs are above threshold.</p>
        ) : (
          <div className="grid gap-3">
            {lowStockAlerts.map((alert) => (
              <div
                key={alert.sku}
                className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-bold text-[#1C3A2F]">{alert.title || alert.sku}</p>
                  <p className="text-xs text-[#1C3A2F]/65 font-mono">SKU: {alert.sku}</p>
                </div>
                <div className="flex gap-4 text-xs font-bold tabular-nums">
                  <span className="text-amber-800">Sydney (2120): {alert.stock_sydney}</span>
                  <span className="text-[#1C3A2F]">Brisbane (4207): {alert.stock_brisbane}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Orders & AusPost Fulfillment */}
      <div className="bg-white rounded-3xl border border-[#1C3A2F]/10 p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#1C3A2F] flex items-center gap-2">
          <Truck className="w-5 h-5 text-[#C85A32]" />
          Orders &amp; AusPost Fulfillment
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#1C3A2F]/10 text-xs uppercase text-[#1C3A2F]/60">
                <th className="py-3 pr-4">Order</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Hub</th>
                <th className="py-3 pr-4">Total (AUD)</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">AusPost Tracking</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C3A2F]/8">
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="py-3.5 pr-4 font-bold tabular-nums">{order.orderNumber}</td>
                  <td className="py-3.5 pr-4">
                    <div className="font-semibold">{order.customer}</div>
                    <div className="text-xs text-[#1C3A2F]/65">{order.suburbState}</div>
                  </td>
                  <td className="py-3.5 pr-4 text-xs font-mono">{order.warehouse}</td>
                  <td className="py-3.5 pr-4 font-bold tabular-nums">
                    {formatAudCents(order.totalCents)}
                  </td>
                  <td className="py-3.5 pr-4">
                    <span className="px-2.5 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-xs font-bold uppercase">
                      {order.status}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <input
                      type="text"
                      placeholder="Enter AusPost ID..."
                      value={order.trackingNumber}
                      onChange={(e) => updateTracking(order.id, e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-[#1C3A2F]/20 text-xs font-mono w-48 focus:outline-none focus:border-[#1C3A2F]"
                    />
                    {savingId === order.id && (
                      <span className="ml-2 text-[11px] text-[#1C3A2F]/60">Saved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bundle & Promo Rules */}
      <div className="bg-white rounded-3xl border border-[#1C3A2F]/10 p-6 space-y-3">
        <h2 className="text-lg font-bold text-[#1C3A2F] flex items-center gap-2">
          <Tag className="w-5 h-5 text-[#1C3A2F]" />
          Active Promo &amp; Bundle Conversion Rules
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-[#F9F8F4] border border-[#1C3A2F]/10">
            <p className="font-bold text-sm">Bundle Tier 1 &amp; 2</p>
            <p className="text-[#1C3A2F]/70 mt-1">
              3+ items = 15% off • 5+ items = 25% off (/products/bundle)
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#F9F8F4] border border-[#1C3A2F]/10">
            <p className="font-bold text-sm">Subscribe &amp; Save</p>
            <p className="text-[#1C3A2F]/70 mt-1">
              15% off + Free AusPost Shipping (4, 8, or 12 weeks)
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#F9F8F4] border border-[#1C3A2F]/10">
            <p className="font-bold text-sm">Cart Drawer Thresholds</p>
            <p className="text-[#1C3A2F]/70 mt-1">
              Free Shipping at A$79 • Free Bamboo Cutlery at A$120
            </p>
          </div>
        </div>
      </div>

      {/* Review Moderation */}
      <div className="bg-white rounded-3xl border border-[#1C3A2F]/10 p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#1C3A2F] flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#1C3A2F]" />
          Australian Review Moderation
        </h2>
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-2xl bg-[#F9F8F4] border border-[#1C3A2F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
            >
              <div>
                <p className="font-bold">
                  {rev.authorName} ({rev.suburbState}) — {rev.rating}★
                </p>
                <p className="text-xs text-[#1C3A2F]/75 mt-0.5">{rev.body}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleReviewApproved(rev.id, rev.isApproved)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  rev.isApproved
                    ? "bg-[#E4EFE9] text-[#1C3A2F]"
                    : "bg-gray-200 text-gray-700"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {rev.isApproved ? "Approved" : "Pending"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
