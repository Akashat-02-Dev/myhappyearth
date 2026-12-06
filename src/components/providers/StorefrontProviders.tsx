// src/components/providers/StorefrontProviders.tsx
"use client";

import CartDrawer from "@/components/cart/CartDrawer";
import SwapQuizModal from "@/components/quiz/SwapQuizModal";

/**
 * Global storefront overlays mounted in RootLayout so the Slide-Out Cart Drawer
 * and 60-Second Swap Quiz Modal work cleanly across every route with zero reload.
 */
export default function StorefrontProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <CartDrawer />
      <SwapQuizModal />
    </>
  );
}
