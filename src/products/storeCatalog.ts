import {
  products as sampleProducts,
  type Category,
  type Combo,
  type GearCollection,
  type GearTag,
  type Product,
} from "@/config/catalog";
import { fetchPublishedCollections } from "@/collections/publishedCollections";
import { fetchCategories } from "@/products/publishedCategories";
import { fetchPublishedCombos } from "@/products/publishedCombos";
import { fetchPublishedProducts } from "@/products/publishedProducts";
import { fetchTags } from "@/products/publishedTags";

export type StoreCatalog = {
  source: "firestore" | "sample";
  products: Product[];
  collections: GearCollection[];
  categories: Category[];
  tags: GearTag[];
  combos: Combo[];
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
  const [collections, categories, tags, combos] = await Promise.all([
    loadCollections(),
    fetchCategories(),
    fetchTags(),
    fetchPublishedCombos(),
  ]);
  try {
    const read = await fetchPublishedProducts();
    // Live documents exist: show only published rows. An all-draft or all-deleted
    // collection stays empty instead of bringing the sample catalogue back.
    if (read.documentCount > 0) {
      return { source: "firestore", products: read.products, collections, categories, tags, combos };
    }
  } catch {
    // Keep the sample catalogue so listings stay up when the read fails.
  }
  return { source: "sample", products: sampleProducts, collections, categories, tags, combos };
}

/** Build-time and request-time catalogue. A failed or empty Firestore read falls back to the sample rows. */
export function loadStoreCatalog(): Promise<StoreCatalog> {
  if (!cached) cached = loadUncached();
  return cached;
}
