// src/types/commerce.ts

export type SalesChannel = "personal" | "commercial" | "both";
export type WarehouseCode = "SYD_NSW_2120" | "BNE_QLD_4207";
export type PurchaseType = "one_time" | "subscription";
export type SubscriptionIntervalWeeks = 4 | 8 | 12;

export interface EcoCertification {
  code: string;
  label: string;
  standardBody?: string;
  docUrl?: string;
}

export interface CategoryRecord {
  id: string;
  slug: string;
  name: string;
  subtitle?: string;
  industry?: string;
  description?: string;
  contents?: string;
  channel: SalesChannel;
  heroImageUrl: string;
  sortOrder: number;
}

export interface ProductVariantRecord {
  id: string;
  productId: string;
  sku: string;
  title: string;
  priceAudCents: number;
  weightGrams: number;
  stockSydney: number;
  stockBrisbane: number;
  lowStockThreshold: number;
  imageUrl: string;
  isDefault: boolean;
}

export interface ProductRecord {
  id: string;
  slug: string;
  legacyFirebaseId?: string;
  categoryId?: string;
  categorySlugs: string[];
  categoryNames: string[];
  name: string;
  subtitle?: string;
  descriptionMd: string;
  channel: SalesChannel;
  basePriceAudCents: number;
  compareAtPriceCents?: number;
  subDiscountPct: number;
  isSubscribable: boolean;
  isBestseller: boolean;
  badge?: string;
  lifestyleImageUrl?: string;
  imageUrls: string[];
  materials: string[];
  sizes: string[];
  roomTags: string[];
  plasticItemsReplacedEst: number;
  ecoCertifications: EcoCertification[];
  materialBreakdown: string;
  avgRating: number;
  reviewCount: number;
  isActive: boolean;
  variants: ProductVariantRecord[];
}

export interface ReviewRecord {
  id: string;
  productId: string;
  authorName: string;
  suburbState: string;
  rating: number;
  body: string;
  photoUrls: string[];
  isVerifiedBuyer: boolean;
  isApproved: boolean;
  createdAt: string;
}

export interface BlogSectionRecord {
  heading: string;
  paragraphs: string[];
  image?: string;
}

export interface BlogPostRecord {
  id: string;
  slug: string;
  category: string;
  title: string;
  heroImage: string;
  authorName: string;
  authorImage: string;
  linkedinLink?: string;
  date: string;
  readTime: string;
  sections: BlogSectionRecord[];
}

export interface CheckoutLineItemInput {
  productId: string;
  variantId: string;
  quantity: number;
  purchaseType: PurchaseType;
  intervalWeeks?: SubscriptionIntervalWeeks;
  bundleGroupId?: string;
}

export interface CheckoutCalculation {
  currency: "aud";
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  gstCents: number;
  totalCents: number;
  abnTaxInvoiceRequired: boolean;
  dispatchWarehouse: WarehouseCode;
  freeShippingUnlocked: boolean;
  freeGiftUnlocked: boolean;
  estimatedPlasticItemsReplaced: number;
}
