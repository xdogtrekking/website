import { products as sampleProducts, type Product } from "@/config/catalog";
import { fetchPublishedProducts } from "@/lib/publishedCatalog";

export type StoreCatalog = {
  source: "firestore" | "sample";
  products: Product[];
};

let cached: Promise<StoreCatalog> | null = null;

async function loadUncached(): Promise<StoreCatalog> {
  try {
    const read = await fetchPublishedProducts();
    // Live documents exist: show only published rows. An all-draft or all-deleted
    // collection stays empty instead of bringing the sample catalogue back.
    if (read.documentCount > 0) return { source: "firestore", products: read.products };
  } catch {
    // Keep the sample catalogue so listings stay up when the read fails.
  }
  return { source: "sample", products: sampleProducts };
}

/** Build-time and request-time catalogue. A failed or empty Firestore read falls back to the sample rows. */
export function loadStoreCatalog(): Promise<StoreCatalog> {
  if (!cached) cached = loadUncached();
  return cached;
}
