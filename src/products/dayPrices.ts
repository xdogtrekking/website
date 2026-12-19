import type { DayPrice } from "@/config/catalog";

function positiveInt(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 ? value : null;
}

function finiteAmount(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Day-price rows from a published product or combo document. */
export function dayPricesFrom(value: unknown): DayPrice[] {
  if (!Array.isArray(value)) return [];
  const rows: DayPrice[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const days = positiveInt(row.days);
    const price = finiteAmount(row.price);
    if (days == null || price == null) continue;
    const discountedPrice = finiteAmount(row.discountedPrice);
    rows.push(discountedPrice == null ? { days, price } : { days, price, discountedPrice });
  }
  return rows;
}
