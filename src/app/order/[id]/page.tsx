// src/app/order/[id]/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Leaf,
  Share2,
  Truck,
  Sparkles,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { formatAudCents } from "@/lib/stripe";
import { useCartStore } from "@/store/useCartStore";

interface StoredOrder {
  orderNumber: string;
  email: string;
  fullName: string;
  originLabel: string;
  shippingMethod: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  gstCents: number;
  totalCents: number;
  plasticItemsReplaced: number;
  items: Array<{
    name: string;
    variantTitle: string;
    quantity: number;
    unitPriceCents: number;
    imageUrl: string;
  }>;
  createdAt: string;
}

const emptySubscribe = () => () => {};

export default function OrderThankYouPage() {
  const params = useParams();
  const orderId = Array.isArray(params.id) ? params.id[0] : params.id || "MHE-2026-00481";
  const addItem = useCartStore((s) => s.addItem);

  const getOrderSnapshot = useCallback(() => {
    try {
      return localStorage.getItem(`mhe-order-${orderId}`);
    } catch {
      return null;
    }
  }, [orderId]);

  const rawOrder = useSyncExternalStore(
    emptySubscribe,
    getOrderSnapshot,
    () => null
  );

  const order = useMemo<StoredOrder | null>(() => {
    if (!rawOrder) return null;
    try {
      return JSON.parse(rawOrder) as StoredOrder;
    } catch {
      return null;
    }
  }, [rawOrder]);

  const [secondsLeft, setSecondsLeft] = useState(600); // 10-minute post-purchase timer
  const [upsellClaimed, setUpsellClaimed] = useState(false);
  const [copiedReferral, setCopiedReferral] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const mins = Math.floor(secondsLeft / 60);
  const secs = (secondsLeft % 60).toString().padStart(2, "0");
  const referralUrl = `https://myhappyearth.com.au/?ref=${encodeURIComponent(orderId.slice(-6))}`;

  const handleCopyReferral = () => {
    navigator.clipboard?.writeText(referralUrl).catch(() => {});
    setCopiedReferral(true);
    setTimeout(() => setCopiedReferral(false), 2000);
  };

  const handleClaimUpsell = () => {
    addItem(
      {
        productId: "prod-compostable-loofah-3pk",
        slug: "natural-loofah-dish-sponge-3-pack",
        variantId: "var-loofah-3pk",
        variantTitle: "3-Pack — Post-Purchase 25% Off",
        name: "Natural Loofah Dish Sponge (3-Pack)",
        imageUrl:
          "https://images.unsplash.com/photo-1556910110-a5a63dfd393c?q=80&w=400&auto=format&fit=crop",
        unitPriceCents: 900,
        quantity: 1,
        purchaseType: "one_time",
        plasticItemsReplacedEst: 18,
      },
      false
    );
    setUpsellClaimed(true);
  };

  return (
    <main className="min-h-screen flex flex-col bg-[#F9F8F4]">
      <Navbar invert={true} permanentInvert={true} />

      <div className="flex-grow pt-36 pb-24 px-5 md:px-10 max-w-4xl mx-auto w-full space-y-8">
        {/* Confirmation Header */}
        <div className="p-8 rounded-3xl bg-white border border-[#1C3A2F]/10 shadow-xs space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            Order Confirmed • {orderId}
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#1C3A2F]">
            Thank you{order?.fullName ? `, ${order.fullName.split(" ")[0]}` : ""}! Your Aussie swap parcel is queued.
          </h1>
          <p className="text-sm text-[#1C3A2F]/75 flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#C85A32]" />
            Dispatch hub:{" "}
            <strong>{order?.originLabel || "Thornleigh NSW 2120"}</strong> •
            Carbon-Neutral Australia Post
          </p>

          {order && (
            <div className="pt-4 border-t border-[#1C3A2F]/10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs tabular-nums">
              <div>
                <p className="text-[#1C3A2F]/60">Total Paid (AUD)</p>
                <p className="text-base font-extrabold">
                  {formatAudCents(order.totalCents)}
                </p>
              </div>
              <div>
                <p className="text-[#1C3A2F]/60">Includes 10% GST</p>
                <p className="text-base font-bold">
                  {formatAudCents(order.gstCents)}
                </p>
              </div>
              <div>
                <p className="text-[#1C3A2F]/60">Tax Invoice</p>
                <p className="font-bold">
                  {order.totalCents >= 8250 ? "ABN Issued" : "Standard Receipt"}
                </p>
              </div>
              <div>
                <p className="text-[#1C3A2F]/60">Track &amp; Manage</p>
                <Link
                  href="/account"
                  className="font-bold text-[#C85A32] hover:underline"
                >
                  Open Customer Portal →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* 1-Click Post-Purchase Upsell (10-min timer, 25% off) */}
        <div className="p-6 sm:p-7 rounded-3xl bg-[#1C3A2F] text-[#F9F8F4] flex flex-col sm:flex-row items-center justify-between gap-6 shadow-lg">
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 rounded-2xl overflow-hidden shrink-0 bg-white">
              <Image
                src="https://images.unsplash.com/photo-1556910110-a5a63dfd393c?q=80&w=400&auto=format&fit=crop"
                alt="Loofah Sponge 3-Pack"
                fill
                sizes="80px"
                loading="lazy"
                className="object-cover"
              />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FBBF24] tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                Bonus Box Offer Expires in {mins}:{secs} • 25% Off
              </span>
              <h2 className="text-lg font-extrabold">
                Add a 3-Pack Natural Loofah Sponge for A$9.00
              </h2>
              <p className="text-xs text-[#F9F8F4]/80">
                Ships free inside this exact same parcel—no extra shipping fee.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={upsellClaimed || secondsLeft === 0}
            onClick={handleClaimUpsell}
            className={`px-6 py-3.5 rounded-full font-bold text-sm shrink-0 transition-colors cursor-pointer ${
              upsellClaimed
                ? "bg-emerald-600 text-white"
                : "bg-[#C85A32] hover:bg-[#B04A25] text-white"
            }`}
          >
            {upsellClaimed ? "Added to Parcel ✓" : "1-Click Add — A$9.00"}
          </button>
        </div>

        {/* Shareable Impact Card + Give A$15, Get A$15 Referral */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-[#E4EFE9] border border-[#1C3A2F]/10 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1C3A2F]">
              <Leaf className="w-4 h-4" />
              Your Swap Impact Card
            </span>
            <h3 className="text-2xl font-extrabold text-[#1C3A2F] tabular-nums">
              ~{order?.plasticItemsReplaced || 120} plastic items replaced
            </h3>
            <p className="text-xs text-[#1C3A2F]/80 leading-relaxed">
              Every item in your box is plastic-free, packed in recycled kraft paper, and dispatched via carbon-neutral Australia Post.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-[#1C3A2F]/10 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C85A32]">
              <Sparkles className="w-4 h-4" />
              Give A$15, Get A$15
            </span>
            <h3 className="text-xl font-extrabold text-[#1C3A2F]">
              Share with Aussie friends &amp; family
            </h3>
            <p className="text-xs text-[#1C3A2F]/75">
              They get A$15 off their first Starter Swap Kit, and you earn A$15 credit on your next refill.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                readOnly
                value={referralUrl}
                className="flex-1 px-3.5 py-2 rounded-xl bg-[#F9F8F4] border border-[#1C3A2F]/12 text-xs font-mono"
              />
              <button
                type="button"
                onClick={handleCopyReferral}
                className="px-4 py-2 rounded-xl bg-[#1C3A2F] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedReferral ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
            <Link
              href="/account"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#C85A32] hover:underline pt-1"
            >
              <Share2 className="w-3.5 h-3.5" />
              View referral credits in your portal →
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
