import type { GearMode, Product } from "@/config/catalog";
import {
  asBoolean,
  asString,
  asStringArray,
  isPublishedStatus,
  queryPublishedFirestoreDocuments,
} from "@/lib/firestoreRest";
import { buyPriceBand, buyPriceFrom } from "./buyPrice";
import { dayPricesFrom } from "./dayPrices";
import { photosFromAssets } from "./photosFromAssets";

function sizesFromAttributes(attributes: unknown): string[] {
  if (!Array.isArray(attributes)) return [];
  const rows = attributes.filter((item): item is Record<string, unknown> => !!item && typeof item === "object");
  const size = rows.find((item) => asString(item.name).toLowerCase() === "size");
  return asStringArray(size?.values);
}

function rupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function priceBand(mode: GearMode, sortPrice: unknown, buyPrice: ReturnType<typeof buyPriceFrom>): string {
  if (mode === "buy" && buyPrice) return buyPriceBand(buyPrice);
  if (typeof sortPrice !== "number" || !Number.isFinite(sortPrice)) return "";
  return mode === "buy" ? rupees(sortPrice) : `From ${rupees(sortPrice)} / day`;
}

/** Storefront shows `published` rows only. Draft, deleted, and missing status stay off public pages. */
export function isShownOnStorefront(status: unknown): boolean {
  return isPublishedStatus(status);
}

function isStorefrontProduct(data: Record<string, unknown>): boolean {
  return isShownOnStorefront(data.status);
}

export function productFromPublishedDoc(id: string, data: Record<string, unknown>): Product | null {
  if (!id || !isStorefrontProduct(data)) return null;
  const slug = asString(data.pageSlug) || asString(data.slug);
  const name = asString(data.name);
  if (!slug || !name) return null;

  const buy = asBoolean(data.buy);
  const rent = asBoolean(data.rent);
  const mode: GearMode = buy && !rent ? "buy" : "rent";
  const categoryIds = asStringArray(data.categoryIds);
  const categoryId = categoryIds[0] ?? asString(data.categoryId) ?? "";
  const collectionIds = asStringArray(data.collectionIds);
  const tagId = asString(data.tagId);
  const photos = photosFromAssets(data.assets);
  const ogImageUrl = asString(data.ogImageUrl);
  const seo = data.seo && typeof data.seo === "object" ? (data.seo as Record<string, unknown>) : undefined;
  const description = asString(seo?.description) || asString(data.description);
  const brand = asString(data.brand);
  const keywords = [name, brand, ...categoryIds].filter((item) => item.length > 0);
  const sizes = rent ? sizesFromAttributes(data.attributes) : [];
  const dayPrices = dayPricesFrom(data.dayPrices);
  const buyPrice = buyPriceFrom(data.buyPrice);
  const securityDeposit = securityDepositFrom(data.securityDeposit);
  const gst = gstPercentFrom(data.gst);

  return {
    id,
    slug,
    name,
    categoryId,
    categoryIds: categoryIds.length > 0 ? categoryIds : undefined,
    collectionIds: collectionIds.length > 0 ? collectionIds : undefined,
    tagId: tagId || undefined,
    mode,
    buy,
    rent,
    priceBand: priceBand(mode, data.sortPrice, buyPrice),
    keywords,
    destinations: [],
    available: true,
    sizes: sizes.length > 0 ? sizes : undefined,
    photos: photos.length > 0 ? photos : undefined,
    ogImageUrl: ogImageUrl || undefined,
    description: description || undefined,
    dayPrices: dayPrices.length > 0 ? dayPrices : undefined,
    buyPrice,
    securityDeposit,
    gst,
  };
}

/** A stored finite amount, including 0. Missing or non-numeric values are left unset. */
export function securityDepositFrom(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
}

/** GST percent 0–100. Missing or out-of-range values are left unset. */
export function gstPercentFrom(value: unknown): number | undefined {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100 ? value : undefined;
}

export type ProductListRead = {
  /** Published documents returned by the query. */
  documentCount: number;
  products: Product[];
};

/** Read published products. Query only — this storefront never writes the catalogue. */
export async function fetchPublishedProducts(): Promise<ProductListRead> {
  const read = await queryPublishedFirestoreDocuments("products", "Product");
  const products: Product[] = [];
  for (const doc of read.documents) {
    const mapped = productFromPublishedDoc(doc.id, doc.data);
    if (mapped) products.push(mapped);
  }
  return { documentCount: read.documentCount, products };
}
