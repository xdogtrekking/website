import type { BuyPrice } from "@/config/catalog";

function finiteAmount(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Buy price from a published product document. Same payable fields as a dayPrices row. */
export function buyPriceFrom(value: unknown): BuyPrice | undefined {
  if (!value || typeof value !== "object") return undefined;
  const row = value as Record<string, unknown>;
  const price = finiteAmount(row.price);
  if (price == null) return undefined;
  const discountedPrice = finiteAmount(row.discountedPrice);
  return discountedPrice == null ? { price } : { price, discountedPrice };
}

/** Payable buy amount: discountedPrice when the field is present, otherwise price. */
export function buyPayableAmount(row: BuyPrice): number {
  return typeof row.discountedPrice === "number" ? row.discountedPrice : row.price;
}

export function rupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

/** Listing copy for a buy amount. Matches the buy-only price band. */
export function buyPriceBand(row: BuyPrice): string {
  return rupees(buyPayableAmount(row));
}
