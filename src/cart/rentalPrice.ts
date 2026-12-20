import type { CollectionDiscount, Combo, DayPrice, GearCollection, Product } from "@/config/catalog";
import type { CartLine } from "./cart";

export type RentalCatalog = {
  products: Product[];
  combos: Combo[];
  collections: GearCollection[];
};

export type LineQuote = {
  lineId: string;
  amount: number | null;
  note: string;
};

export type CartQuote = {
  days: number | null;
  lines: LineQuote[];
  /** Sum of stored product deposits. Null when no cart product stores an amount. */
  securityDeposit: number | null;
  total: number | null;
  complete: boolean;
};

/** Payable for a day option: discountedPrice when the field is present, otherwise price. */
export function payableAmount(row: DayPrice): number {
  return typeof row.discountedPrice === "number" ? row.discountedPrice : row.price;
}

function isoFromLocal(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayIso(): string {
  return isoFromLocal(new Date());
}

export function addCalendarDays(start: string, days: number): string {
  const [year, month, day] = start.split("-").map(Number);
  const next = new Date(year, month - 1, day + days);
  return isoFromLocal(next);
}

/**
 * Rental length is the calendar days from the start date to the end date.
 * Same convention as the enquiry helper: end = start + days.
 * The same date for delivery and pickup is a 1-day rental.
 */
export function rentalDays(start: string, end: string): number | null {
  if (!start || !end || end < start) return null;
  const [sy, sm, sd] = start.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  const days = Math.round((endUtc - startUtc) / 86_400_000);
  if (days === 0) return 1;
  return days >= 1 ? days : null;
}

/** Longest rental the date picker accepts. Pickup on start + 90 days is a 90-day rental. */
export const MAX_RENTAL_DAYS = 90;

export function rentalWithinLimit(start: string, end: string): boolean {
  const days = rentalDays(start, end);
  return days != null && days <= MAX_RENTAL_DAYS;
}

/** After a delivery day is chosen, a pickup day must stay inside the 90-day window in either direction. */
export function rentalDayAllowed(anchor: string, day: string): boolean {
  if (!anchor || !day || day === anchor) return true;
  return day < anchor ? rentalWithinLimit(day, anchor) : rentalWithinLimit(anchor, day);
}

/** Every stored day-price row is offered. The row key is the rental length. */
export function offeredDayPrices(dayPrices: DayPrice[] | undefined): DayPrice[] {
  return [...(dayPrices ?? [])].sort((a, b) => a.days - b.days);
}

/**
 * Exact tier uses that payable amount.
 * Longer than the longest tier uses that tier's payable per day for every day.
 * A length between two stored windows uses the nearest stored window strictly below it:
 * that window's payable divided by its days, times the requested length.
 * A length shorter than every stored window has no price.
 */
export function rentalAmountForDays(rows: DayPrice[], days: number): number | null {
  if (rows.length === 0 || days < 1) return null;
  const sorted = [...rows].sort((a, b) => a.days - b.days);
  const exact = sorted.find((row) => row.days === days);
  if (exact) return payableAmount(exact);
  const top = sorted[sorted.length - 1];
  if (days > top.days) {
    const topPayable = payableAmount(top);
    return topPayable + (days - top.days) * (topPayable / top.days);
  }
  let floor: DayPrice | null = null;
  for (const row of sorted) {
    if (row.days < days) floor = row;
  }
  if (!floor || floor.days < 1) return null;
  return (payableAmount(floor) / floor.days) * days;
}

/** Collection discount on the line amount. Fixed off is taken once from the line. */
export function applyCollectionDiscount(amount: number, discount: CollectionDiscount | undefined): number {
  if (!discount || discount.value <= 0) return amount;
  if (discount.type === "percent") return Math.max(0, amount * (1 - discount.value / 100));
  return Math.max(0, amount - discount.value);
}

function lineRows(line: CartLine, catalog: RentalCatalog): DayPrice[] {
  if (line.comboId) {
    const combo = catalog.combos.find((item) => item.id === line.comboId);
    return offeredDayPrices(combo?.dayPrices);
  }
  const product = line.productId ? catalog.products.find((item) => item.id === line.productId) : undefined;
  return offeredDayPrices(product?.dayPrices);
}

export function quoteCartLine(line: CartLine, days: number | null, catalog: RentalCatalog): LineQuote {
  if (days == null) {
    return { lineId: line.id, amount: null, note: "Choose an end date after the start date." };
  }
  const rows = lineRows(line, catalog);
  const unit = rentalAmountForDays(rows, days);
  if (unit == null) {
    return { lineId: line.id, amount: null, note: `No rental price is set for ${days} days.` };
  }
  const collection = line.collectionId
    ? catalog.collections.find((item) => item.id === line.collectionId)
    : undefined;
  const amount = applyCollectionDiscount(unit * line.quantity, collection?.discount);
  return { lineId: line.id, amount, note: "" };
}

/**
 * Stored deposit for each distinct product in the cart, added once.
 * Quantity is not multiplied: docs leave that pending.
 * A combo line adds nothing: a combo deposit is pending, and member deposits are not used.
 * A product with no stored amount adds nothing.
 */
export function cartSecurityDeposit(lines: CartLine[], catalog: RentalCatalog): number | null {
  const seen = new Set<string>();
  let sum = 0;
  let found = false;
  for (const line of lines) {
    if (!line.productId || seen.has(line.productId)) continue;
    seen.add(line.productId);
    const product = catalog.products.find((item) => item.id === line.productId);
    if (typeof product?.securityDeposit !== "number") continue;
    sum += product.securityDeposit;
    found = true;
  }
  return found ? sum : null;
}

export function quoteCart(lines: CartLine[], start: string, end: string, catalog: RentalCatalog): CartQuote {
  const days = rentalDays(start, end);
  const quoted = lines.map((line) => quoteCartLine(line, days, catalog));
  const complete = quoted.length > 0 && quoted.every((line) => line.amount != null);
  const rental = complete ? quoted.reduce((sum, line) => sum + (line.amount ?? 0), 0) : null;
  const securityDeposit = cartSecurityDeposit(lines, catalog);
  const total = rental == null ? null : rental + (securityDeposit ?? 0);
  return { days, lines: quoted, securityDeposit, total, complete };
}

/** Shortest rental length that every current line can price exactly. */
export function defaultRentalDays(lines: CartLine[], catalog: RentalCatalog): number | null {
  if (lines.length === 0) return null;
  const maps = lines.map((line) => lineRows(line, catalog));
  if (maps.some((rows) => rows.length === 0)) return maps.find((rows) => rows.length > 0)?.[0]?.days ?? null;
  const shared = maps[0]
    .map((row) => row.days)
    .filter((days) => maps.every((rows) => rows.some((row) => row.days === days)))
    .sort((a, b) => a - b);
  return shared[0] ?? maps[0][0]?.days ?? null;
}

export function defaultRentalRange(lines: CartLine[], catalog: RentalCatalog): { start: string; end: string } {
  const start = todayIso();
  const days = defaultRentalDays(lines, catalog);
  return { start, end: days ? addCalendarDays(start, days) : "" };
}

export function rupees(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  return `₹${rounded.toLocaleString("en-IN")}`;
}
