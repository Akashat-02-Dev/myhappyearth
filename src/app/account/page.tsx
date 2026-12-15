// src/app/account/page.tsx
"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Package,
  RefreshCw,
  Leaf,
  Copy,
  Check,
  PauseCircle,
  PlayCircle,
  SkipForward,
  Truck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { formatAudCents } from "@/lib/stripe";

interface DemoSubscription {
  id: string;
  productName: string;
  variantTitle: string;
  intervalWeeks: 4 | 8 | 12;
  priceCents: number;
  status: "active" | "paused";
  nextDate: string;
}

const emptySubscribe = () => () => {};

function getLastOrderNumberSnapshot(): string {
  try {
    return localStorage.getItem("mhe-last-order-number") || "MHE-2026-00481";
  } catch {
    return "MHE-2026-00481";
  }
}

export default function AccountPortalPage() {
  const lastOrderNumber = useSyncExternalStore(
    emptySubscribe,
    getLastOrderNumberSnapshot,
    () => "MHE-2026-00481"
  );
  const [copied, setCopied] = useState(false);

  const [subscriptions, setSubscriptions] = useState<DemoSubscription[]>([
    {
      id: "sub-1",
      productName: "AS 5810 Compostable Caddy Liners (50-Pack)",
      variantTitle: "8L Caddy — 50 Bags",
      intervalWeeks: 8,
      priceCents: 1270,
      status: "active",
      nextDate: "2027-01-18",
    },
    {
      id: "sub-2",
      productName: "Soft Bamboo Toothbrushes (4-Pack)",
      variantTitle: "4-Pack — Adult Soft",
      intervalWeeks: 12,
      priceCents: 1440,
      status: "active",
      nextDate: "2027-02-04",
    },
  ]);

  const toggleStatus = (id: string) => {
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, status: s.status === "active" ? "paused" : "active" }
          : s
      )
    );
  };

  const skipNextBox = (id: string) => {
    setSubscriptions((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const d = new Date(s.nextDate);
        d.setDate(d.getDate() + s.intervalWeeks * 7);
        return { ...s, nextDate: d.toISOString().slice(0, 10) };
      })
    );
  };

  const changeInterval = (id: string, intervalWeeks: 4 | 8 | 12) => {
    setSubscriptions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, intervalWeeks } : s))
    );
  };

  const referralLink = "https://myhappyearth.com.au/?ref=AUSSIE15";

  return (
    <main className="min-h-screen flex flex-col bg-[#F9F8F4]">
      <Navbar invert={true} permanentInvert={true} />

      <div className="flex-grow pt-36 pb-24 px-5 md:px-10 max-w-6xl mx-auto w-full space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="px-3 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-xs font-bold uppercase tracking-wider">
              Customer Portal
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold text-[#1C3A2F] mt-2">
              Your Swaps, Subscriptions &amp; AusPost Tracking
            </h1>
          </div>
          <Link
            href="/products/shop?path=personal"
            className="px-6 py-3 rounded-full bg-[#C85A32] hover:bg-[#B04A25] text-white text-sm font-bold transition-colors w-fit"
          >
            Add Another Swap
          </Link>
        </div>

        {/* Top Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-white border border-[#1C3A2F]/10 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/65">
              <Truck className="w-4 h-4 text-[#C85A32]" />
              Latest Order
            </div>
            <p className="text-xl font-extrabold tabular-nums">
              {lastOrderNumber}
            </p>
            <p className="text-xs text-[#1C3A2F]/70">
              AusPost Carbon-Neutral • Dispatched from Thornleigh NSW 2120
            </p>
            <Link
              href={`/order/${encodeURIComponent(lastOrderNumber)}`}
              className="inline-block text-xs font-bold text-[#C85A32] hover:underline pt-1"
            >
              View Tax Invoice &amp; Tracking →
            </Link>
          </div>

          <div className="p-6 rounded-3xl bg-[#E4EFE9]/75 border border-[#1C3A2F]/10 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1C3A2F]">
              <Leaf className="w-4 h-4" />
              Personal Impact Tracker
            </div>
            <p className="text-2xl font-extrabold tabular-nums">
              ~310 plastic items replaced
            </p>
            <p className="text-xs text-[#1C3A2F]/80">
              Estimated cumulative household swap across your recurring &amp; one-time orders.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-[#1C3A2F]/10 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C85A32]">
              Give A$15, Get A$15
            </p>
            <p className="text-xs text-[#1C3A2F]/75">
              Share your link with Aussie neighbours. They save A$15, you get A$15 off your next refill.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={referralLink}
                className="flex-1 px-3 py-2 rounded-xl bg-[#F9F8F4] border border-[#1C3A2F]/12 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(referralLink).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#1C3A2F] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </div>

        {/* 1-Click Subscription Controls */}
        <section className="space-y-4">
          <h2 className="text-2xl font-extrabold text-[#1C3A2F] flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-[#C85A32]" />
            Manage Subscribe &amp; Save (15% Off)
          </h2>

          <div className="grid gap-4">
            {subscriptions.map((sub) => (
              <div
                key={sub.id}
                className="p-6 rounded-3xl bg-white border border-[#1C3A2F]/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        sub.status === "active"
                          ? "bg-[#E4EFE9] text-[#1C3A2F]"
                          : "bg-[#D97706]/15 text-[#B45309]"
                      }`}
                    >
                      {sub.status}
                    </span>
                    <span className="text-xs text-[#1C3A2F]/65 tabular-nums">
                      Next Dispatch: <strong>{sub.nextDate}</strong>
                    </span>
                  </div>
                  <h3 className="text-lg font-bold">{sub.productName}</h3>
                  <p className="text-xs text-[#1C3A2F]/70 tabular-nums">
                    {sub.variantTitle} • {formatAudCents(sub.priceCents)} every{" "}
                    {sub.intervalWeeks} weeks
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex rounded-full bg-[#F9F8F4] p-1 border border-[#1C3A2F]/10">
                    {([4, 8, 12] as const).map((wk) => (
                      <button
                        key={wk}
                        type="button"
                        onClick={() => changeInterval(sub.id, wk)}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                          sub.intervalWeeks === wk
                            ? "bg-[#1C3A2F] text-white"
                            : "text-[#1C3A2F]/70 hover:text-[#1C3A2F]"
                        }`}
                      >
                        {wk}w
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => skipNextBox(sub.id)}
                    className="px-4 py-2 rounded-full bg-[#E4EFE9] hover:bg-[#1C3A2F] hover:text-white text-[#1C3A2F] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    Skip Next
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleStatus(sub.id)}
                    className="px-4 py-2 rounded-full border border-[#1C3A2F]/20 hover:border-[#C85A32] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {sub.status === "active" ? (
                      <>
                        <PauseCircle className="w-3.5 h-3.5 text-[#D97706]" />
                        Pause
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-3.5 h-3.5 text-emerald-700" />
                        Resume
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* AusPost Tracking Lookup Placeholder */}
        <section className="p-6 rounded-3xl bg-white border border-[#1C3A2F]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Package className="w-6 h-6 text-[#1C3A2F]" />
            <div>
              <h3 className="font-bold text-base">Need Commercial / Bulk Orders?</h3>
              <p className="text-xs text-[#1C3A2F]/70">
                Hospitality, offices, and events are served on our dedicated Earth at Scale portal.
              </p>
            </div>
          </div>
          <Link
            href="/products/commercial"
            className="px-5 py-2.5 rounded-full bg-[#1C3A2F] text-white text-xs font-bold shrink-0"
          >
            Go to Earth at Scale →
          </Link>
        </section>
      </div>

      <Footer />
    </main>
  );
}
