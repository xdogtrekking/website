import type { CollectionDiscount, GearCollection, Product } from "@/config/catalog";

export function collectionByPageSlug(pageSlug: string, list: GearCollection[]) {
  return list.find((item) => item.pageSlug === pageSlug);
}

export function productsForCollection(collectionId: string, list: Product[]) {
  return list.filter((item) => (item.collectionIds ?? []).includes(collectionId));
}

export function collectionHref(pageSlug: string) {
  return `/products/collections/${pageSlug}/`;
}

export function collectionDiscountLabel(discount: CollectionDiscount | undefined) {
  if (!discount || discount.value <= 0) return "";
  if (discount.type === "fixed") return `₹${discount.value.toLocaleString("en-IN")} off`;
  return `${discount.value}% off`;
}
