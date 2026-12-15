// src/lib/repositories/catalogUtils.ts
import {
  commercialCategories,
  personalCategories,
} from "@/data/productsCategoriesData";
import type { EcoCertification } from "@/types/commerce";

const PERSONAL_CATEGORY_SET = new Set(
  personalCategories.map((c) => c.title.toLowerCase())
);
const COMMERCIAL_CATEGORY_SET = new Set(
  commercialCategories.map((c) => c.title.toLowerCase())
);

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function parsePriceToCents(priceStr: unknown): number {
  if (typeof priceStr === "number" && Number.isFinite(priceStr)) {
    return Math.max(0, Math.round(priceStr * 100));
  }
  if (!priceStr) return 1995;
  const match = String(priceStr).match(/[\d.]+/);
  if (!match) return 1995;
  const parsed = parseFloat(match[0]);
  return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed * 100)) : 1995;
}

export function formatPriceFromCents(cents: number): string {
  return `AUD ${(Math.max(0, cents) / 100).toFixed(2)}`;
}

export function inferChannel(
  categories: string[]
): "personal" | "commercial" | "both" {
  let hasPersonal = false;
  let hasCommercial = false;
  for (const cat of categories) {
    const lower = cat.toLowerCase();
    if (PERSONAL_CATEGORY_SET.has(lower)) hasPersonal = true;
    if (COMMERCIAL_CATEGORY_SET.has(lower)) hasCommercial = true;
  }
  if (hasPersonal && hasCommercial) return "both";
  if (hasCommercial) return "commercial";
  return "personal";
}

export function inferRoomTags(
  name: string,
  categories: string[],
  materials: string[]
): string[] {
  const haystack =
    `${name} ${categories.join(" ")} ${materials.join(" ")}`.toLowerCase();
  const rooms: string[] = [];
  if (
    /(tooth|brush|comb|soap|personal|bathroom|daily rituals|welcome suite|comfort|healing)/.test(
      haystack
    )
  ) {
    rooms.push("Bathroom");
  }
  if (
    /(bag|tote|bottle|sip|carry|cutlery|travel|straw|tumbler|cup|stay|gather)/.test(
      haystack
    )
  ) {
    rooms.push("On-the-Go");
  }
  if (
    /(kitchen|plate|bowl|dining|sponge|loofah|wrap|liner|table|tray|spoon|fork|knife)/.test(
      haystack
    ) ||
    rooms.length === 0
  ) {
    rooms.push("Kitchen");
  }
  return Array.from(new Set(rooms));
}

export function inferEcoCertifications(
  materials: string[],
  name: string
): EcoCertification[] {
  const haystack = `${name} ${materials.join(" ")}`.toLowerCase();
  const certs: EcoCertification[] = [];
  if (/(compost|bagasse|areca|loofah|beeswax|paper|bio)/.test(haystack)) {
    certs.push({
      code: "AS 5810 / AS 4736",
      label: "Compostable Plant-Based Basis",
      standardBody: "Australian Composting Standards Scope",
      docUrl: "/our-impact",
    });
  }
  if (/(bamboo|wood|jute|cotton|paper)/.test(haystack)) {
    certs.push({
      code: "FSC 100%",
      label: "Responsibly Sourced Plant Fibre",
      standardBody: "Chain-of-Custody Timber & Bamboo",
      docUrl: "/our-impact",
    });
  }
  if (/(stainless|steel|glass)/.test(haystack)) {
    certs.push({
      code: "BPA-FREE",
      label: "Food-Grade Reusable Material",
      standardBody: "AS 2070 Food Contact Compliant",
      docUrl: "/our-impact",
    });
  }
  if (certs.length === 0) {
    certs.push({
      code: "Plastic-Free",
      label: `Primary material: ${materials.join(", ") || "Natural Fibre"}`,
      docUrl: "/our-impact",
    });
  }
  return certs;
}

export function sanitizeProductImageUrl(url: string | undefined): string {
  if (!url || !url.trim()) return "/products/organic-living.jpg";
  const trimmed = url.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/")
  ) {
    return trimmed;
  }
  return `/products/${trimmed.split("/").pop()}`;
}
