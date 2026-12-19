import { products as sampleProducts, type GearCollection, type Product } from "@/config/catalog";
import { fetchPublishedCollections } from "@/collections/publishedCollections";
import { fetchPublishedProducts } from "@/products/publishedProducts";

export type StoreCatalog = {
  source: "firestore" | "sample";
  products: Product[];
  collections: GearCollection[];
};

let cached: Promise<StoreCatalog> | null = null;

async function loadCollections(): Promise<GearCollection[]> {
  try {
    return await fetchPublishedCollections();
  } catch {
    // Collection list failure must not drop the product catalogue.
    return [];
  }
}

async function loadUncached(): Promise<StoreCatalog> {
  const collections = await loadCollections();
  try {
    const read = await fetchPublishedProducts();
    // Live documents exist: show only published rows. An all-draft or all-deleted
    // collection stays empty instead of bringing the sample catalogue back.
    if (read.documentCount > 0) return { source: "firestore", products: read.products, collections };
  } catch {
    // Keep the sample catalogue so listings stay up when the read fails.
  }
  return { source: "sample", products: sampleProducts, collections };
}

/** Build-time and request-time catalogue. A failed or empty Firestore read falls back to the sample rows. */
export function loadStoreCatalog(): Promise<StoreCatalog> {
  if (!cached) cached = loadUncached();
  return cached;
}
