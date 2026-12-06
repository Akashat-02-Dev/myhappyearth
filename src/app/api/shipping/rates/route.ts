// src/app/api/shipping/rates/route.ts
import { NextResponse } from "next/server";
import { selectDispatchWarehouse } from "@/lib/checkout/pricing";
import {
  EXPRESS_AUSPOST_SHIPPING_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_AUSPOST_SHIPPING_CENTS,
} from "@/lib/stripe";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const postcode = (searchParams.get("postcode") || "2000").trim();
  const state = (searchParams.get("state") || "").trim().toUpperCase();
  const weightGrams = Math.max(
    100,
    Number.parseInt(searchParams.get("weight_g") || "650", 10) || 650
  );
  const subtotalCents =
    Number.parseInt(searchParams.get("subtotal_cents") || "0", 10) || 0;
  const hasSubscription = searchParams.get("has_sub") === "true";

  const warehouse = selectDispatchWarehouse(postcode, state);
  const originPostcode = warehouse === "BNE_QLD_4207" ? "4207" : "2120";
  const originLabel =
    warehouse === "BNE_QLD_4207"
      ? "Holmview QLD 4207"
      : "Thornleigh NSW 2120";

  const freeStandard =
    hasSubscription || subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS;

  // Weight surcharge above 1.5kg for deterministic fallback
  const extraKgSteps = Math.max(0, Math.ceil((weightGrams - 1500) / 1000));
  const standardCents = freeStandard
    ? 0
    : STANDARD_AUSPOST_SHIPPING_CENTS + extraKgSteps * 200;
  const expressCents = EXPRESS_AUSPOST_SHIPPING_CENTS + extraKgSteps * 300;

  // Optional live AusPost PAC API integration when AUSPOST_API_KEY is provisioned
  if (process.env.AUSPOST_API_KEY && /^\d{4}$/.test(postcode)) {
    try {
      const weightKg = (weightGrams / 1000).toFixed(2);
      const url = `https://digitalapi.auspost.com.au/postage/parcel/domestic/service.json?from_postcode=${originPostcode}&to_postcode=${postcode}&length=26&width=20&height=12&weight=${weightKg}`;
      const res = await fetch(url, {
        headers: { "AUTH-KEY": process.env.AUSPOST_API_KEY },
      });
      if (res.ok) {
        const pacData = await res.json();
        const services: Array<{ code: string; name: string; price: string }> =
          pacData?.services?.service || [];
        const pacStd = services.find((s) =>
          s.code.includes("AUS_PARCEL_REGULAR")
        );
        const pacExp = services.find((s) =>
          s.code.includes("AUS_PARCEL_EXPRESS")
        );
        return NextResponse.json({
          source: "auspost_pac_live",
          warehouse,
          originLabel,
          rates: [
            {
              id: "standard",
              label: "AusPost Carbon-Neutral Standard",
              eta: "2–4 business days",
              priceCents: freeStandard
                ? 0
                : pacStd
                  ? Math.round(parseFloat(pacStd.price) * 100)
                  : standardCents,
            },
            {
              id: "express",
              label: "AusPost Express Post (Same-Day Cutoff)",
              eta: "1–2 business days",
              priceCents: pacExp
                ? Math.round(parseFloat(pacExp.price) * 100)
                : expressCents,
            },
          ],
        });
      }
    } catch (err) {
      console.warn("AusPost PAC live lookup failed, using fallback rates:", err);
    }
  }

  return NextResponse.json({
    source: "auspost_local_estimate",
    warehouse,
    originLabel,
    rates: [
      {
        id: "standard",
        label: "AusPost Carbon-Neutral Standard",
        eta:
          warehouse === "BNE_QLD_4207" || postcode.startsWith("2")
            ? "1–3 business days"
            : "3–5 business days",
        priceCents: standardCents,
      },
      {
        id: "express",
        label: "AusPost Express Post (Same-Day Cutoff)",
        eta: "1–2 business days",
        priceCents: expressCents,
      },
    ],
  });
}
