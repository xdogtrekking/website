import type { GearMode, Product, ProductPhoto } from "@/config/catalog";
import { asBoolean, asString, asStringArray, listFirestoreDocuments } from "@/lib/firestoreRest";

function photosFromAssets(assets: unknown): ProductPhoto[] {
  if (!Array.isArray(assets)) return [];
  const photos: ProductPhoto[] = [];
  for (const row of assets) {
    if (!row || typeof row !== "object") continue;
    const asset = row as Record<string, unknown>;
    const type = asString(asset.type);
    const url = asString(asset.url);
    if (!url) continue;
    if (type && type !== "photo") continue;
    const listingUrl = asString(asset.listingUrl);
    photos.push(listingUrl ? { url, listingUrl } : { url });
  }
  return photos;
}

function sizesFromAttributes(attributes: unknown): string[] {
  if (!Array.isArray(attributes)) return ["One size"];
  const rows = attributes.filter((item): item is Record<string, unknown> => !!item && typeof item === "object");
  const size = rows.find((item) => asString(item.name).toLowerCase() === "size") ?? rows[0];
  const values = asStringArray(size?.values);
  return values.length > 0 ? values : ["One size"];
}

function rupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function priceBand(mode: GearMode, sortPrice: unknown): string {
  if (typeof sortPrice !== "number" || !Number.isFinite(sortPrice)) return "";
  return mode === "buy" ? rupees(sortPrice) : `From ${rupees(sortPrice)} / day`;
}

function uniqueIds(ids: string[]): string[] {
  return [...new Set(ids)];
}

/**
 * Storefront shows published rows, plus legacy rows with no status.
 * `draft` and `deleted` stay off listings, search, cart, and PDP.
 * Firestore rules still allow reading those documents, so this filter is required.
 */
export function isShownOnStorefront(status: unknown): boolean {
  const value = asString(status);
  if (value === "draft" || value === "deleted") return false;
  return value === "" || value === "published";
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
  // `rent` is the offer field. Leftover `sell` still counts until live documents are migrated.
  const rent = Object.prototype.hasOwnProperty.call(data, "rent")
    ? asBoolean(data.rent)
    : asBoolean(data.sell);
  const mode: GearMode = buy && !rent ? "buy" : "rent";
  const categoryIds = asStringArray(data.categoryIds);
  const categoryId = categoryIds[0] ?? asString(data.categoryId) ?? "";
  const collectionIds = uniqueIds([...asStringArray(data.collectionIds), ...asStringArray(data.slugIds)]);
  const photos = photosFromAssets(data.assets);
  const ogImageUrl = asString(data.ogImageUrl);
  const seo = data.seo && typeof data.seo === "object" ? (data.seo as Record<string, unknown>) : undefined;
  const description = asString(seo?.description) || asString(data.description);
  const brand = asString(data.brand);
  const keywords = [name, brand, ...categoryIds].filter((item) => item.length > 0);

  return {
    id,
    slug,
    name,
    categoryId,
    categoryIds: categoryIds.length > 0 ? categoryIds : undefined,
    collectionIds: collectionIds.length > 0 ? collectionIds : undefined,
    mode,
    priceBand: priceBand(mode, data.sortPrice),
    keywords,
    destinations: [],
    available: true,
    sizes: mode === "rent" ? sizesFromAttributes(data.attributes) : undefined,
    photos: photos.length > 0 ? photos : undefined,
    ogImageUrl: ogImageUrl || undefined,
    description: description || undefined,
  };
}

export type ProductListRead = {
  /** Documents returned by the list, including `draft` and `deleted`. */
  documentCount: number;
  products: Product[];
};

/** Read storefront products. GET only — this storefront never writes the catalogue. */
export async function fetchPublishedProducts(): Promise<ProductListRead> {
  const read = await listFirestoreDocuments("products", "Product");
  const products: Product[] = [];
  for (const doc of read.documents) {
    const mapped = productFromPublishedDoc(doc.id, doc.data);
    if (mapped) products.push(mapped);
  }
  return { documentCount: read.documentCount, products };
}
