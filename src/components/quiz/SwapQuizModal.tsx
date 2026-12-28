// src/components/quiz/SwapQuizModal.tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Sparkles,
  Utensils,
  Bath,
  Briefcase,
  Users,
  CheckCircle2,
  ArrowLeft,
  Leaf,
} from "lucide-react";
import { useCartStore, type AddCartItemPayload } from "@/store/useCartStore";
import { SEED_PRODUCTS } from "@/data/catalogSeed";
import { formatAudCents } from "@/lib/stripe";

type RoomFocus = "Kitchen" | "Bathroom" | "On-the-Go";
type HouseholdSize = "solo" | "couple" | "family";
type TopFrustration = "soft_plastic" | "microplastics" | "busy_on_the_go";

function buildRecommendedKit(
  room: RoomFocus,
  household: HouseholdSize,
  frustration: TopFrustration
): AddCartItemPayload[] {
  const byId = new Map(SEED_PRODUCTS.map((p) => [p.id, p]));

  const pickedIds: string[] = [];
  if (room === "Kitchen") {
    pickedIds.push(
      "prod-compostable-bin-liners",
      "prod-beeswax-food-wraps",
      "prod-compostable-loofah-3pk"
    );
  } else if (room === "Bathroom") {
    pickedIds.push(
      "prod-bamboo-toothbrush-4pk",
      "prod-compostable-loofah-3pk",
      "prod-insulated-steel-bottle"
    );
  } else {
    pickedIds.push(
      "prod-insulated-steel-bottle",
      "prod-bamboo-cutlery-set",
      "prod-organic-jute-market-tote"
    );
  }

  if (frustration === "soft_plastic" && !pickedIds.includes("prod-compostable-bin-liners")) {
    pickedIds[2] = "prod-compostable-bin-liners";
  }
  if (frustration === "busy_on_the_go" && !pickedIds.includes("prod-bamboo-cutlery-set")) {
    pickedIds[2] = "prod-bamboo-cutlery-set";
  }

  const multiplier = household === "family" ? 2 : 1;

  return pickedIds
    .map((id) => byId.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((product) => {
      const defaultVar =
        product.variants.find((v) => v.isDefault) || product.variants[0];
      return {
        productId: product.id,
        slug: product.slug,
        variantId: defaultVar.id,
        variantTitle: defaultVar.title,
        name: product.name,
        imageUrl: defaultVar.imageUrl || product.imageUrls[0],
        unitPriceCents: defaultVar.priceAudCents,
        quantity: multiplier,
        purchaseType: "one_time" as const,
        subDiscountPct: product.subDiscountPct,
        plasticItemsReplacedEst: product.plasticItemsReplacedEst,
      };
    });
}

export default function SwapQuizModal() {
  const { isQuizOpen, closeQuiz, addBundleOrQuizKit } = useCartStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [room, setRoom] = useState<RoomFocus>("Kitchen");
  const [household, setHousehold] = useState<HouseholdSize>("couple");
  const [frustration, setFrustration] = useState<TopFrustration>("soft_plastic");

  const recommendedKit = buildRecommendedKit(room, household, frustration);
  const rawCents = recommendedKit.reduce(
    (sum, item) => sum + item.unitPriceCents * (item.quantity || 1),
    0
  );
  const discountedCents = Math.round(rawCents * 0.8);
  const totalPlasticReplaced = recommendedKit.reduce(
    (sum, item) => sum + (item.plasticItemsReplacedEst || 20) * (item.quantity || 1),
    0
  );

  const handleClose = () => {
    closeQuiz();
    setTimeout(() => setStep(1), 250);
  };

  return (
    <AnimatePresence>
      {isQuizOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#1C3A2F]/50 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative z-10 w-full max-w-xl rounded-3xl bg-[#F9F8F4] text-[#1C3A2F] shadow-2xl border border-[#1C3A2F]/10 overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="60-Second Find Your Swap Quiz"
          >
            {/* Header */}
            <div className="glass-panel px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {step > 1 && step < 4 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                    className="p-1.5 rounded-full hover:bg-[#1C3A2F]/10 cursor-pointer"
                    aria-label="Previous step"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C85A32]">
                  <Sparkles className="w-3.5 h-3.5" />
                  {step < 4 ? `60-Second Swap Quiz • Step ${step} of 3` : "Your Curated Starter Kit"}
                </span>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 rounded-full hover:bg-[#1C3A2F]/10 cursor-pointer"
                aria-label="Close quiz"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Progress bar */}
            <div className="h-1.5 w-full bg-[#E4EFE9]">
              <div
                className="h-full bg-[#C85A32] transition-all duration-300"
                style={{ width: `${(step / 4) * 100}%` }}
              />
            </div>

            <div className="p-6 sm:p-8">
              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-2xl font-bold">Which space do you want to swap first?</h3>
                    <p className="text-sm text-[#1C3A2F]/70 mt-1">
                      Tap one option to tailor your Australian plastic-free starter kit.
                    </p>
                  </div>
                  <div className="grid gap-3">
                    {[
                      {
                        value: "Kitchen" as RoomFocus,
                        title: "Kitchen & Pantry",
                        desc: "Ditch cling wrap, yellow sponges & soft bin liners",
                        icon: Utensils,
                      },
                      {
                        value: "Bathroom" as RoomFocus,
                        title: "Bathroom Rituals",
                        desc: "Plastic-free oral care & natural body scrubbers",
                        icon: Bath,
                      },
                      {
                        value: "On-the-Go" as RoomFocus,
                        title: "Commute & Market Runs",
                        desc: "Insulated steel hydration, travel cutlery & jute totes",
                        icon: Briefcase,
                      },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setRoom(opt.value);
                            setStep(2);
                          }}
                          className="p-4 rounded-2xl bg-white border border-[#1C3A2F]/10 hover:border-[#C85A32] hover:shadow-md text-left flex items-center gap-4 transition-all cursor-pointer group"
                        >
                          <div className="p-3 rounded-xl bg-[#E4EFE9] text-[#1C3A2F] group-hover:bg-[#C85A32] group-hover:text-white transition-colors">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-bold text-base">{opt.title}</p>
                            <p className="text-xs text-[#1C3A2F]/70">{opt.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-2xl font-bold">How many people in your household?</h3>
                    <p className="text-sm text-[#1C3A2F]/70 mt-1">
                      We size pack quantities so you aren&apos;t reordering every fortnight.
                    </p>
                  </div>
                  <div className="grid gap-3">
                    {[
                      { value: "solo" as HouseholdSize, title: "Just Me (1 person)", desc: "Compact essentials for apartments & studios" },
                      { value: "couple" as HouseholdSize, title: "Couple / Sharehouse (2–3)", desc: "Our most popular Aussie household balance" },
                      { value: "family" as HouseholdSize, title: "Busy Family (4+)", desc: "Doubled quantities for kids, lunches & daily dishes" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setHousehold(opt.value);
                          setStep(3);
                        }}
                        className="p-4 rounded-2xl bg-white border border-[#1C3A2F]/10 hover:border-[#C85A32] hover:shadow-md text-left flex items-center gap-4 transition-all cursor-pointer group"
                      >
                        <div className="p-3 rounded-xl bg-[#E4EFE9] text-[#1C3A2F] group-hover:bg-[#C85A32] group-hover:text-white transition-colors">
                          <Users className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-base">{opt.title}</p>
                          <p className="text-xs text-[#1C3A2F]/70">{opt.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-2xl font-bold">What&apos;s your biggest daily frustration?</h3>
                    <p className="text-sm text-[#1C3A2F]/70 mt-1">
                      Final tap — we&apos;ll unlock your 20% off Starter Kit right away.
                    </p>
                  </div>
                  <div className="grid gap-3">
                    {[
                      {
                        value: "soft_plastic" as TopFrustration,
                        title: "Too much soft plastic & bin clutter",
                        desc: "Prioritise AS 5810 FOGO-ready compostables & wraps",
                      },
                      {
                        value: "microplastics" as TopFrustration,
                        title: "Worried about microplastics in food & water",
                        desc: "Prioritise pure stainless steel, loofah & untreated bamboo",
                      },
                      {
                        value: "busy_on_the_go" as TopFrustration,
                        title: "Takeaway waste during busy workweeks",
                        desc: "Prioritise grab-and-go reusable cutlery & insulated bottles",
                      },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setFrustration(opt.value);
                          setStep(4);
                        }}
                        className="p-4 rounded-2xl bg-white border border-[#1C3A2F]/10 hover:border-[#C85A32] hover:shadow-md text-left flex items-center gap-4 transition-all cursor-pointer group"
                      >
                        <div className="p-3 rounded-xl bg-[#E4EFE9] text-[#1C3A2F] group-hover:bg-[#C85A32] group-hover:text-white transition-colors">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-base">{opt.title}</p>
                          <p className="text-xs text-[#1C3A2F]/70">{opt.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="inline-block px-2.5 py-1 rounded-full bg-[#E4EFE9] text-[#1C3A2F] text-xs font-bold mb-2">
                        20% Off Starter Kit Unlocked
                      </span>
                      <h3 className="text-2xl font-bold">
                        Your {room} Swap Kit
                      </h3>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="text-xs line-through text-[#1C3A2F]/50 block">
                        {formatAudCents(rawCents)}
                      </span>
                      <span className="text-2xl font-extrabold text-[#C85A32]">
                        {formatAudCents(discountedCents)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    {recommendedKit.map((item) => (
                      <div
                        key={item.variantId}
                        className="p-3 rounded-2xl bg-white border border-[#1C3A2F]/8 flex items-center gap-3"
                      >
                        <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-[#F9F8F4] shrink-0">
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            fill
                            sizes="56px"
                            loading="lazy"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate">{item.name}</p>
                          <p className="text-xs text-[#1C3A2F]/65">
                            {item.variantTitle} • Qty {item.quantity}
                          </p>
                        </div>
                        <span className="text-sm font-semibold tabular-nums">
                          {formatAudCents(item.unitPriceCents * (item.quantity || 1))}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-xl bg-[#E4EFE9] text-xs font-medium flex items-center gap-2">
                    <Leaf className="w-4 h-4 text-[#1C3A2F] shrink-0" />
                    <span>
                      Replaces an estimated{" "}
                      <strong className="tabular-nums">{totalPlasticReplaced}+</strong>{" "}
                      single-use plastic items • 30-Day Love-It Guarantee.
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      addBundleOrQuizKit(recommendedKit, {
                        isQuizKit: true,
                        openDrawer: true,
                      })
                    }
                    className="w-full py-4 rounded-full bg-[#C85A32] hover:bg-[#B04A25] text-white font-bold text-base shadow-lg transition-colors cursor-pointer"
                  >
                    Add My Kit to Cart — Save 20% ({formatAudCents(discountedCents)})
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
