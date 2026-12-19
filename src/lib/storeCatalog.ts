import { products as sampleProducts, type Product } from "@/config/catalog";
import { fetchPublishedProducts } from "@/lib/publishedCatalog";

export type StoreCatalog = {
  source: "firestore" | "sample";
  products: Product[];
};

let cached: Promise<StoreCatalog> | null = null;

async function loadUncached(): Promise<StoreCatalog> {
  try {
    const published = await fetchPublishedProducts();
    if (published.length > 0) return { source: "firestore", products: published };
  } catch {
    // Keep the sample catalogue so listings stay up when the read fails.
  }
  return { source: "sample", products: sampleProducts };
}

/** Build-time and request-time catalogue. Empty Firestore falls back to the sample rows. */
export function loadStoreCatalog(): Promise<StoreCatalog> {
  if (!cached) cached = loadUncached();
  return cached;
}
