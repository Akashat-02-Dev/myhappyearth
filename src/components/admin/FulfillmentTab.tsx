// src/components/admin/FulfillmentTab.tsx
"use client";

import React, { useState } from "react";
import {
  Truck,
  AlertTriangle,
  CheckCircle2,
  Tag,
  MessageSquare,
} from "lucide-react";
import { SEED_PRODUCTS, SEED_REVIEWS } from "@/data/catalogSeed";
import { formatAudCents } from "@/lib/stripe";

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  customer: string;
  suburbState: string;
  warehouse: "SYD_NSW_2120" | "BNE_QLD_4207";
  totalCents: number;
  status: "paid" | "packed" | "shipped";
  trackingNumber: string;
}

export default function FulfillmentTab() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([
    {
      id: "ord-1",
      orderNumber: "MHE-2026-00481",
      customer: "Hannah M.",
      suburbState: "Newtown, NSW 2042",
      warehouse: "SYD_NSW_2120",
      totalCents: 8490,
      status: "paid",
      trackingNumber: "",
    },
    {
      id: "ord-2",
      orderNumber: "MHE-2026-00482",
      customer: "Chloe W.",
      suburbState: "Paddington, QLD 4064",
      warehouse: "BNE_QLD_4207",
      totalCents: 12490,
      status: "packed",
      trackingNumber: "AP-3391082741AU",
    },
  ]);

  const [reviews, setReviews] = useState(SEED_REVIEWS);

  const lowStockAlerts = SEED_PRODUCTS.flatMap((p) =>
    p.variants
      .filter(
        (v) =>
          v.stockSydney <= v.lowStockThreshold ||
          v.stockBrisbane <= v.lowStockThreshold
      )
      .map((v) => ({
        sku: v.sku,
        name: `${p.name} (${v.title})`,
        stockSydney: v.stockSydney,
        stockBrisbane: v.stockBrisbane,
        threshold: v.lowStockThreshold,
      }))
  );

  const updateTracking = (id: string, trackingNumber: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id
          ? {
              ...o,
              trackingNumber,
              status: trackingNumber.trim() ? "shipped" : o.status,
            }
          : o
      )
    );
  };

  const toggleReviewApproved = (id: string) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isApproved: !r.isApproved } : r))
    );
  };

  return (
    <div className="space-y-8">
      {/* Low Stock Alerts (Sydney NSW 2120 & Brisbane QLD 4207) */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#1C3A2F] flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-[#D97706]" />
          Warehouse Low-Stock Alerts (Thornleigh NSW 2120 &amp; Holmview QLD 4207)
        </h2>
        {lowStockAlerts.length === 0 ? (
          <p className="text-sm text-gray-500">All SKUs are above threshold.</p>
        ) : (
          <div className="grid gap-3">
            {lowStockAlerts.map((alert) => (
              <div
                key={alert.sku}
                className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-bold text-gray-900">{alert.name}</p>
                  <p className="text-xs text-gray-600 font-mono">
                    SKU: {alert.sku}
                  </p>
                </div>
                <div className="flex gap-4 text-xs font-bold tabular-nums">
                  <span className="text-amber-800">
                    Sydney (2120): {alert.stockSydney}
                  </span>
                  <span className="text-gray-700">
                    Brisbane (4207): {alert.stockBrisbane}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Orders & AusPost Tracking Fulfillment */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#1C3A2F] flex items-center gap-2">
          <Truck className="w-5 h-5 text-[#C85A32]" />
          Orders &amp; AusPost Fulfillment
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                <th className="py-3 pr-4">Order</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Hub</th>
                <th className="py-3 pr-4">Total (AUD)</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">AusPost Tracking</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="py-3.5 pr-4 font-bold tabular-nums">
                    {order.orderNumber}
                  </td>
                  <td className="py-3.5 pr-4">
                    <div className="font-semibold">{order.customer}</div>
                    <div className="text-xs text-gray-500">
                      {order.suburbState}
                    </div>
                  </td>
                  <td className="py-3.5 pr-4 text-xs font-mono">
                    {order.warehouse}
                  </td>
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
                      className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-mono w-48 focus:outline-none focus:border-[#1C3A2F]"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Bundle & Promo Rules */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-3">
        <h2 className="text-lg font-bold text-[#1C3A2F] flex items-center gap-2">
          <Tag className="w-5 h-5 text-[#1C3A2F]" />
          Active Promo &amp; Bundle Conversion Rules
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-[#F9F8F4] border border-gray-200">
            <p className="font-bold text-sm">Bundle Tier 1 &amp; 2</p>
            <p className="text-gray-600 mt-1">
              3+ items = 15% off • 5+ items = 25% off (/products/bundle)
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F9F8F4] border border-gray-200">
            <p className="font-bold text-sm">Subscribe &amp; Save</p>
            <p className="text-gray-600 mt-1">
              15% off + Free AusPost Shipping (4, 8, or 12 weeks)
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F9F8F4] border border-gray-200">
            <p className="font-bold text-sm">Cart Drawer Thresholds</p>
            <p className="text-gray-600 mt-1">
              Free Shipping at A$79 • Free Bamboo Cutlery at A$120
            </p>
          </div>
        </div>
      </div>

      {/* Review Moderation */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#1C3A2F] flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#1C3A2F]" />
          Australian Review Moderation
        </h2>
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-xl bg-[#F9F8F4] border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
            >
              <div>
                <p className="font-bold">
                  {rev.authorName} ({rev.suburbState}) — {rev.rating}★
                </p>
                <p className="text-xs text-gray-600 mt-0.5">{rev.body}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleReviewApproved(rev.id)}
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
