"use client";

import type { Product } from "@/config/catalog";
import { useRentalDates } from "@/cart/RentalDatesProvider";
import { offeredDayPrices, rentalAmountForDays, rupees } from "@/cart/rentalPrice";

/** Card rent price for the shared delivery-to-pickup length. Falls back to the stored price band. */
export function ProductRentPrice({ product }: { product: Product }) {
  const { days } = useRentalDates();
  if (product.mode !== "rent") return null;
  if (days != null) {
    const amount = rentalAmountForDays(offeredDayPrices(product.dayPrices), days);
    if (amount != null) return <>{rupees(amount)}</>;
  }
  return product.priceBand ? <>{product.priceBand}</> : null;
}
