import type { GearCollection, Product } from "@/config/catalog";

export function collectionByPageSlug(pageSlug: string, list: GearCollection[]) {
  return list.find((item) => item.pageSlug === pageSlug);
}

export function productsForCollection(collectionId: string, list: Product[]) {
  return list.filter((item) => (item.collectionIds ?? []).includes(collectionId));
}

export function collectionHref(pageSlug: string) {
  return `/products/collections/${pageSlug}/`;
}
