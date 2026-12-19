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
import { fetchDefaultDays } from "@/products/catalogSettings";
import { fetchPublishedProducts } from "@/products/publishedProducts";
import { fetchTags } from "@/products/publishedTags";

export type StoreCatalog = {
  source: "firestore" | "sample";
  products: Product[];
  collections: GearCollection[];
  categories: Category[];
  tags: GearTag[];
  combos: Combo[];
  /** Catalogue default rental days. null when catalogSettings is not publicly readable. */
  defaultDays: number[] | null;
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
  const [collections, categories, tags, combos, defaultDays] = await Promise.all([
    loadCollections(),
    fetchCategories(),
    fetchTags(),
    fetchPublishedCombos(),
    fetchDefaultDays(),
  ]);
  try {
    const read = await fetchPublishedProducts();
    // Published query returned rows: show those products only.
    if (read.documentCount > 0) {
      return { source: "firestore", products: read.products, collections, categories, tags, combos, defaultDays };
    }
  } catch {
    // Keep the sample catalogue so listings stay up when the read fails.
  }
  return { source: "sample", products: sampleProducts, collections, categories, tags, combos, defaultDays };
}

/** Build-time and request-time catalogue. A failed or empty Firestore read falls back to the sample rows. */
export function loadStoreCatalog(): Promise<StoreCatalog> {
  if (!cached) cached = loadUncached();
  return cached;
}
