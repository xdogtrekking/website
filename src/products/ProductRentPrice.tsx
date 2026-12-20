"use client";

import type { Product } from "@/config/catalog";
import { useCatalog } from "@/products/CatalogProvider";
import { useRentalDates } from "@/cart/RentalDatesProvider";
import { applyCollectionDiscount, offeredDayPrices, rentalAmountForDays, rupees } from "@/cart/rentalPrice";

/** Card rent price for the shared day count. A collection page then applies that collection discount. */
export function ProductRentPrice({ product, collectionId }: { product: Product; collectionId?: string }) {
  const { days } = useRentalDates();
  const catalog = useCatalog();
  if (product.mode !== "rent") return null;
  if (days != null) {
    const amount = rentalAmountForDays(offeredDayPrices(product.dayPrices), days);
    if (amount != null) {
      const collection = collectionId ? catalog.collections.find((item) => item.id === collectionId) : undefined;
      return <>{rupees(applyCollectionDiscount(amount, collection?.discount))}</>;
    }
  }
  return product.priceBand ? <>{product.priceBand}</> : null;
}
