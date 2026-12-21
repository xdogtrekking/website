import type { GearCollection, Product } from "@/config/catalog";
import { collectionShareUrl, productShareUrl } from "@/products/shareMetadata";

export function collectionByPageSlug(pageSlug: string, list: GearCollection[]) {
  return list.find((item) => item.pageSlug === pageSlug);
}

export function productsForCollection(collectionId: string, list: Product[]) {
  return list.filter((item) => (item.collectionIds ?? []).includes(collectionId));
}

export function collectionHref(pageSlug: string) {
  return `/collections/${pageSlug}/`;
}

/** Nav thumb: collection share image, else a member product share image from the baked catalogue. */
export function collectionOptionImage(collection: GearCollection, products: Product[]): string | undefined {
  const own = collectionShareUrl(collection);
  if (own) return own;
  for (const product of productsForCollection(collection.id, products)) {
    const url = productShareUrl(product);
    if (url) return url;
  }
  return undefined;
}
