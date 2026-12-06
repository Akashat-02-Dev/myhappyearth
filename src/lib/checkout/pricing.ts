// src/lib/checkout/pricing.ts
import {
  ABN_TAX_INVOICE_THRESHOLD_CENTS,
  EXPRESS_AUSPOST_SHIPPING_CENTS,
  FREE_GIFT_THRESHOLD_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_AUSPOST_SHIPPING_CENTS,
  calculateGstFromInclusiveCents,
} from "@/lib/stripe";
import type {
  CheckoutCalculation,
  CheckoutLineItemInput,
  ProductRecord,
  WarehouseCode,
} from "@/types/commerce";

/**
 * Selects the nearest operational Australian dispatch warehouse based on
 * destination state/postcode: QLD/NT route to Holmview QLD 4207; all other
 * Australian states route to Thornleigh NSW 2120.
 */
export function selectDispatchWarehouse(postcode?: string, state?: string): WarehouseCode {
  const normalizedState = (state || "").trim().toUpperCase();
  const numericPostcode = Number.parseInt((postcode || "").trim(), 10);

  if (
    normalizedState === "QLD" ||
    normalizedState === "NT" ||
    (Number.isFinite(numericPostcode) && numericPostcode >= 4000 && numericPostcode <= 4999) ||
    (Number.isFinite(numericPostcode) && numericPostcode >= 800 && numericPostcode <= 999)
  ) {
    return "BNE_QLD_4207";
  }

  return "SYD_NSW_2120";
}

/**
 * Calculates authoritative AUD pricing, bundle/subscription discounts,
 * 10% GST component, AusPost shipping, and impact estimate on the server.
 */
export function calculateCheckoutTotals(params: {
  items: CheckoutLineItemInput[];
  products: ProductRecord[];
  shippingMethod?: "standard" | "express";
  postcode?: string;
  state?: string;
  quizKitDiscountApplied?: boolean;
}): CheckoutCalculation {
  const {
    items,
    products,
    shippingMethod = "standard",
    postcode,
    state,
    quizKitDiscountApplied = false,
  } = params;

  const productMap = new Map(products.map((p) => [p.id, p]));
  let subtotalCents = 0;
  let discountCents = 0;
  let hasSubscription = false;
  let bundleUnitCount = 0;
  let estimatedPlasticItemsReplaced = 0;

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product || item.quantity <= 0) continue;

    const variant =
      product.variants.find((v) => v.id === item.variantId) || product.variants[0];
    const unitCents = variant ? variant.priceAudCents : product.basePriceAudCents;
    const lineRawCents = unitCents * item.quantity;

    subtotalCents += lineRawCents;
    estimatedPlasticItemsReplaced += product.plasticItemsReplacedEst * item.quantity;

    if (item.bundleGroupId) {
      bundleUnitCount += item.quantity;
    }

    if (item.purchaseType === "subscription" && product.isSubscribable) {
      hasSubscription = true;
      discountCents += Math.round((lineRawCents * product.subDiscountPct) / 100);
    }
  }

  // Tiered Bundle Builder / Quiz Kit discount on non-subscription subtotal
  if (bundleUnitCount >= 5) {
    discountCents += Math.round((subtotalCents - discountCents) * 0.25);
  } else if (bundleUnitCount >= 3) {
    discountCents += Math.round((subtotalCents - discountCents) * 0.15);
  } else if (quizKitDiscountApplied) {
    discountCents += Math.round((subtotalCents - discountCents) * 0.2);
  }

  const discountedSubtotalCents = Math.max(0, subtotalCents - discountCents);
  const freeShippingUnlocked =
    hasSubscription || discountedSubtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS;
  const freeGiftUnlocked = discountedSubtotalCents >= FREE_GIFT_THRESHOLD_CENTS;

  const shippingCents =
    shippingMethod === "express"
      ? EXPRESS_AUSPOST_SHIPPING_CENTS
      : freeShippingUnlocked || discountedSubtotalCents === 0
        ? 0
        : STANDARD_AUSPOST_SHIPPING_CENTS;

  const totalCents = discountedSubtotalCents + shippingCents;
  const gstCents = calculateGstFromInclusiveCents(totalCents);

  return {
    currency: "aud",
    subtotalCents,
    discountCents,
    shippingCents,
    gstCents,
    totalCents,
    abnTaxInvoiceRequired: totalCents >= ABN_TAX_INVOICE_THRESHOLD_CENTS,
    dispatchWarehouse: selectDispatchWarehouse(postcode, state),
    freeShippingUnlocked,
    freeGiftUnlocked,
    estimatedPlasticItemsReplaced,
  };
}
