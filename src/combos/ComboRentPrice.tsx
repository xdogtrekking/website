"use client";

import type { Combo } from "@/config/catalog";
import { useRentalDates } from "@/cart/RentalDatesProvider";
import { offeredDayPrices, rentalAmountForDays, rupees } from "@/cart/rentalPrice";

/** Card rent price for the shared day count. Combo uses its own dayPrices, never member sums. */
export function ComboRentPrice({ combo }: { combo: Combo }) {
  const { days } = useRentalDates();
  if (days != null) {
    const amount = rentalAmountForDays(offeredDayPrices(combo.dayPrices), days);
    if (amount != null) return <>{rupees(amount)}</>;
  }
  return combo.priceBand ? <>{combo.priceBand}</> : null;
}
