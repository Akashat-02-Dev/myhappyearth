// src/store/useCartStore.ts
"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  PurchaseType,
  SubscriptionIntervalWeeks,
} from "@/types/commerce";
import {
  FREE_GIFT_THRESHOLD_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
} from "@/lib/stripe";

export interface CartItem {
  key: string; // `${variantId}::${purchaseType}::${intervalWeeks || 0}::${bundleGroupId || ''}`
  productId: string;
  slug: string;
  variantId: string;
  variantTitle: string;
  name: string;
  imageUrl: string;
  unitPriceCents: number;
  quantity: number;
  purchaseType: PurchaseType;
  intervalWeeks?: SubscriptionIntervalWeeks;
  subDiscountPct: number;
  plasticItemsReplacedEst: number;
  bundleGroupId?: string;
}

export interface AddCartItemPayload {
  productId: string;
  slug: string;
  variantId: string;
  variantTitle: string;
  name: string;
  imageUrl: string;
  unitPriceCents: number;
  quantity?: number;
  purchaseType?: PurchaseType;
  intervalWeeks?: SubscriptionIntervalWeeks;
  subDiscountPct?: number;
  plasticItemsReplacedEst?: number;
  bundleGroupId?: string;
}

interface CartStoreState {
  sessionToken: string;
  email: string;
  items: CartItem[];
  isCartOpen: boolean;
  isQuizOpen: boolean;
  quizKitDiscountApplied: boolean;
  celebrationPulseCount: number;

  openCart: () => void;
  closeCart: () => void;
  openQuiz: () => void;
  closeQuiz: () => void;
  setEmail: (email: string) => void;
  addItem: (payload: AddCartItemPayload, openDrawer?: boolean) => void;
  addBundleOrQuizKit: (
    payloads: AddCartItemPayload[],
    options?: { isQuizKit?: boolean; openDrawer?: boolean }
  ) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  toggleItemSubscription: (
    key: string,
    purchaseType: PurchaseType,
    intervalWeeks?: SubscriptionIntervalWeeks
  ) => void;
  clearCart: () => void;
}

function buildKey(
  variantId: string,
  purchaseType: PurchaseType,
  intervalWeeks?: SubscriptionIntervalWeeks,
  bundleGroupId?: string
): string {
  return `${variantId}::${purchaseType}::${intervalWeeks || 0}::${bundleGroupId || ""}`;
}

function generateSessionToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mhe-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleCartSync(state: Pick<CartStoreState, "sessionToken" | "email" | "items" | "quizKitDiscountApplied">) {
  if (typeof window === "undefined") return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    fetch("/api/cart/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionToken: state.sessionToken,
        email: state.email || undefined,
        quizKitDiscountApplied: state.quizKitDiscountApplied,
        items: state.items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          purchaseType: item.purchaseType,
          intervalWeeks: item.intervalWeeks,
          bundleGroupId: item.bundleGroupId,
        })),
      }),
    }).catch(() => {
      // Non-blocking background sync
    });
  }, 500);
}

/** Computes net subtotal cents after subscription, bundle tier, and quiz discounts. */
export function computeCartSummary(items: CartItem[], quizKitDiscountApplied: boolean) {
  let rawSubtotalCents = 0;
  let subscriptionDiscountCents = 0;
  let bundleUnitCount = 0;
  let totalQuantity = 0;
  let plasticItemsReplacedTotal = 0;
  let hasSubscription = false;

  for (const item of items) {
    const lineRaw = item.unitPriceCents * item.quantity;
    rawSubtotalCents += lineRaw;
    totalQuantity += item.quantity;
    plasticItemsReplacedTotal += item.plasticItemsReplacedEst * item.quantity;

    if (item.bundleGroupId) {
      bundleUnitCount += item.quantity;
    }

    if (item.purchaseType === "subscription") {
      hasSubscription = true;
      subscriptionDiscountCents += Math.round((lineRaw * item.subDiscountPct) / 100);
    }
  }

  let promoDiscountCents = 0;
  const remainingAfterSub = rawSubtotalCents - subscriptionDiscountCents;

  if (bundleUnitCount >= 5) {
    promoDiscountCents = Math.round(remainingAfterSub * 0.25);
  } else if (bundleUnitCount >= 3) {
    promoDiscountCents = Math.round(remainingAfterSub * 0.15);
  } else if (quizKitDiscountApplied) {
    promoDiscountCents = Math.round(remainingAfterSub * 0.2);
  }

  const totalDiscountCents = subscriptionDiscountCents + promoDiscountCents;
  const netSubtotalCents = Math.max(0, rawSubtotalCents - totalDiscountCents);
  const freeShippingUnlocked =
    hasSubscription || netSubtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS;
  const freeGiftUnlocked = netSubtotalCents >= FREE_GIFT_THRESHOLD_CENTS;

  return {
    rawSubtotalCents,
    totalDiscountCents,
    netSubtotalCents,
    totalQuantity,
    plasticItemsReplacedTotal,
    hasSubscription,
    freeShippingUnlocked,
    freeGiftUnlocked,
    amountToFreeShippingCents: Math.max(0, FREE_SHIPPING_THRESHOLD_CENTS - netSubtotalCents),
    amountToFreeGiftCents: Math.max(0, FREE_GIFT_THRESHOLD_CENTS - netSubtotalCents),
  };
}

export const useCartStore = create<CartStoreState>()(
  persist(
    (set, get) => ({
      sessionToken: generateSessionToken(),
      email: "",
      items: [],
      isCartOpen: false,
      isQuizOpen: false,
      quizKitDiscountApplied: false,
      celebrationPulseCount: 0,

      openCart: () => set({ isCartOpen: true }),
      closeCart: () => set({ isCartOpen: false }),
      openQuiz: () => set({ isQuizOpen: true }),
      closeQuiz: () => set({ isQuizOpen: false }),

      setEmail: (email) => {
        set({ email });
        scheduleCartSync({ ...get(), email });
      },

      addItem: (payload, openDrawer = true) => {
        const prevSummary = computeCartSummary(
          get().items,
          get().quizKitDiscountApplied
        );
        const purchaseType: PurchaseType = payload.purchaseType || "one_time";
        const intervalWeeks: SubscriptionIntervalWeeks | undefined =
          purchaseType === "subscription" ? payload.intervalWeeks || 8 : undefined;

        const key = buildKey(
          payload.variantId,
          purchaseType,
          intervalWeeks,
          payload.bundleGroupId
        );

        const existing = get().items.find((i) => i.key === key);
        const qtyToAdd = payload.quantity || 1;

        const nextItems = existing
          ? get().items.map((i) =>
              i.key === key ? { ...i, quantity: i.quantity + qtyToAdd } : i
            )
          : [
              ...get().items,
              {
                key,
                productId: payload.productId,
                slug: payload.slug,
                variantId: payload.variantId,
                variantTitle: payload.variantTitle,
                name: payload.name,
                imageUrl: payload.imageUrl,
                unitPriceCents: payload.unitPriceCents,
                quantity: qtyToAdd,
                purchaseType,
                intervalWeeks,
                subDiscountPct: payload.subDiscountPct ?? 15,
                plasticItemsReplacedEst: payload.plasticItemsReplacedEst ?? 25,
                bundleGroupId: payload.bundleGroupId,
              },
            ];

        const nextSummary = computeCartSummary(
          nextItems,
          get().quizKitDiscountApplied
        );
        const crossedFreeShipping =
          !prevSummary.freeShippingUnlocked && nextSummary.freeShippingUnlocked;

        set((s) => ({
          items: nextItems,
          isCartOpen: openDrawer ? true : s.isCartOpen,
          celebrationPulseCount: crossedFreeShipping
            ? s.celebrationPulseCount + 1
            : s.celebrationPulseCount,
        }));

        scheduleCartSync(get());
      },

      addBundleOrQuizKit: (payloads, options) => {
        const groupId = `kit-${Date.now()}`;
        const prevSummary = computeCartSummary(
          get().items,
          get().quizKitDiscountApplied
        );
        const isQuizKit = Boolean(options?.isQuizKit);
        const openDrawer = options?.openDrawer ?? true;

        const nextItems = [...get().items];
        for (const payload of payloads) {
          const purchaseType: PurchaseType = payload.purchaseType || "one_time";
          const intervalWeeks =
            purchaseType === "subscription" ? payload.intervalWeeks || 8 : undefined;
          const bundleGroupId = isQuizKit ? undefined : payload.bundleGroupId || groupId;
          const key = buildKey(
            payload.variantId,
            purchaseType,
            intervalWeeks,
            bundleGroupId
          );

          const existingIdx = nextItems.findIndex((i) => i.key === key);
          if (existingIdx >= 0) {
            nextItems[existingIdx] = {
              ...nextItems[existingIdx],
              quantity: nextItems[existingIdx].quantity + (payload.quantity || 1),
            };
          } else {
            nextItems.push({
              key,
              productId: payload.productId,
              slug: payload.slug,
              variantId: payload.variantId,
              variantTitle: payload.variantTitle,
              name: payload.name,
              imageUrl: payload.imageUrl,
              unitPriceCents: payload.unitPriceCents,
              quantity: payload.quantity || 1,
              purchaseType,
              intervalWeeks,
              subDiscountPct: payload.subDiscountPct ?? 15,
              plasticItemsReplacedEst: payload.plasticItemsReplacedEst ?? 25,
              bundleGroupId,
            });
          }
        }

        const nextQuizDiscount = isQuizKit ? true : get().quizKitDiscountApplied;
        const nextSummary = computeCartSummary(nextItems, nextQuizDiscount);
        const crossedFreeShipping =
          !prevSummary.freeShippingUnlocked && nextSummary.freeShippingUnlocked;

        set((s) => ({
          items: nextItems,
          quizKitDiscountApplied: nextQuizDiscount,
          isQuizOpen: isQuizKit ? false : s.isQuizOpen,
          isCartOpen: openDrawer ? true : s.isCartOpen,
          celebrationPulseCount: crossedFreeShipping
            ? s.celebrationPulseCount + 1
            : s.celebrationPulseCount,
        }));

        scheduleCartSync(get());
      },

      updateQuantity: (key, quantity) => {
        if (quantity <= 0) {
          get().removeItem(key);
          return;
        }
        const prevSummary = computeCartSummary(
          get().items,
          get().quizKitDiscountApplied
        );
        const nextItems = get().items.map((item) =>
          item.key === key ? { ...item, quantity } : item
        );
        const nextSummary = computeCartSummary(
          nextItems,
          get().quizKitDiscountApplied
        );
        const crossedFreeShipping =
          !prevSummary.freeShippingUnlocked && nextSummary.freeShippingUnlocked;

        set((s) => ({
          items: nextItems,
          celebrationPulseCount: crossedFreeShipping
            ? s.celebrationPulseCount + 1
            : s.celebrationPulseCount,
        }));
        scheduleCartSync(get());
      },

      removeItem: (key) => {
        const nextItems = get().items.filter((i) => i.key !== key);
        set({
          items: nextItems,
          quizKitDiscountApplied: nextItems.length === 0 ? false : get().quizKitDiscountApplied,
        });
        scheduleCartSync(get());
      },

      toggleItemSubscription: (key, purchaseType, intervalWeeks = 8) => {
        const nextItems = get().items.map((item) => {
          if (item.key !== key) return item;
          const nextInterval =
            purchaseType === "subscription" ? intervalWeeks : undefined;
          return {
            ...item,
            key: buildKey(
              item.variantId,
              purchaseType,
              nextInterval,
              item.bundleGroupId
            ),
            purchaseType,
            intervalWeeks: nextInterval,
          };
        });
        set({ items: nextItems });
        scheduleCartSync(get());
      },

      clearCart: () => {
        set({ items: [], quizKitDiscountApplied: false });
        scheduleCartSync(get());
      },
    }),
    {
      name: "mhe-v2-cart-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        sessionToken: state.sessionToken,
        email: state.email,
        items: state.items,
        quizKitDiscountApplied: state.quizKitDiscountApplied,
      }),
    }
  )
);
