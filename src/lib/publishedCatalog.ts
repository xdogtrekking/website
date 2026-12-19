import type { CollectionDiscount, GearCollection, GearMode, Product, ProductPhoto } from "@/config/catalog";
import { firebaseConfig } from "@/lib/firebase";

type FirestoreValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
};

type FirestoreDocument = {
  name?: string;
  fields?: Record<string, FirestoreValue>;
};

type ListResponse = {
  documents?: FirestoreDocument[];
  nextPageToken?: string;
};

function decodeValue(value: FirestoreValue | undefined): unknown {
  if (!value) return undefined;
  if (value.stringValue !== undefined) return value.stringValue;
  if (value.integerValue !== undefined) return Number(value.integerValue);
  if (value.doubleValue !== undefined) return value.doubleValue;
  if (value.booleanValue !== undefined) return value.booleanValue;
  if (value.nullValue !== undefined) return null;
  if (value.timestampValue !== undefined) return value.timestampValue;
  if (value.arrayValue) return (value.arrayValue.values ?? []).map((item) => decodeValue(item));
  if (value.mapValue) {
    const fields = value.mapValue.fields ?? {};
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(fields)) out[key] = decodeValue(nested);
    return out;
  }
  return undefined;
}

function decodeFields(fields: Record<string, FirestoreValue> | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [key, value] of Object.entries(fields)) out[key] = decodeValue(value);
  return out;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asBoolean(value: unknown): boolean {
  return value === true;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function documentId(name: string | undefined): string {
  if (!name) return "";
  const parts = name.split("/");
  return parts[parts.length - 1] ?? "";
}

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
  const sell = asBoolean(data.sell);
  const mode: GearMode = buy && !sell ? "buy" : "rent";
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

function uniqueIds(ids: string[]): string[] {
  return [...new Set(ids)];
}

function asNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function discountFrom(value: unknown): CollectionDiscount | undefined {
  if (!value || typeof value !== "object") return undefined;
  const row = value as Record<string, unknown>;
  const type = row.type === "fixed" ? "fixed" : "percent";
  const amount = asNumber(row.value);
  if (amount <= 0) return undefined;
  return { type, value: amount };
}

export function collectionFromPublishedDoc(id: string, data: Record<string, unknown>): GearCollection | null {
  if (!id) return null;
  const pageSlug = asString(data.pageSlug) || asString(data.slug) || id;
  const name = asString(data.name) || pageSlug;
  if (!pageSlug || !name) return null;
  const discount = discountFrom(data.discount);
  return discount ? { id, pageSlug, name, discount } : { id, pageSlug, name };
}

function documentsUrl(collectionName: string, pageToken?: string): string {
  const url = new URL(
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/${collectionName}`,
  );
  url.searchParams.set("pageSize", "300");
  url.searchParams.set("key", firebaseConfig.apiKey);
  if (pageToken) url.searchParams.set("pageToken", pageToken);
  return url.toString();
}

export type ProductListRead = {
  /** Documents returned by the list, including `draft` and `deleted`. */
  documentCount: number;
  products: Product[];
};

/** Read storefront products. GET only — this storefront never writes the catalogue. */
export async function fetchPublishedProducts(): Promise<ProductListRead> {
  const products: Product[] = [];
  let documentCount = 0;
  let pageToken: string | undefined;
  do {
    const response = await fetch(documentsUrl("products", pageToken), { method: "GET" });
    if (!response.ok) {
      throw new Error(`Product list failed (${response.status})`);
    }
    const body = (await response.json()) as ListResponse;
    for (const doc of body.documents ?? []) {
      documentCount += 1;
      const fields = decodeFields(doc.fields);
      const id = asString(fields.id) || documentId(doc.name);
      const mapped = productFromPublishedDoc(id, fields);
      if (mapped) products.push(mapped);
    }
    pageToken = body.nextPageToken;
  } while (pageToken);
  return { documentCount, products };
}

async function listCollectionDocs(collectionName: string): Promise<GearCollection[]> {
  const rows: GearCollection[] = [];
  let pageToken: string | undefined;
  do {
    const response = await fetch(documentsUrl(collectionName, pageToken), { method: "GET" });
    if (!response.ok) {
      throw new Error(`${collectionName} list failed (${response.status})`);
    }
    const body = (await response.json()) as ListResponse;
    for (const doc of body.documents ?? []) {
      const id = asString(decodeFields(doc.fields).id) || documentId(doc.name);
      const mapped = collectionFromPublishedDoc(id, decodeFields(doc.fields));
      if (mapped) rows.push(mapped);
    }
    pageToken = body.nextPageToken;
  } while (pageToken);
  return rows;
}

async function listCollectionDocsSafe(collectionName: string): Promise<GearCollection[]> {
  try {
    return await listCollectionDocs(collectionName);
  } catch {
    return [];
  }
}

/**
 * Read editorial collections. GET only.
 * Prefer `collections`; also read leftover `slugs` until live docs are migrated.
 */
export async function fetchPublishedCollections(): Promise<GearCollection[]> {
  const [current, legacy] = await Promise.all([
    listCollectionDocsSafe("collections"),
    listCollectionDocsSafe("slugs"),
  ]);
  const byId = new Map<string, GearCollection>();
  for (const row of legacy) byId.set(row.id, row);
  for (const row of current) byId.set(row.id, row);
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}
