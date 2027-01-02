import type { Combo, DayPrice, GearCollection, Product } from "@/config/catalog";
import type { BookingOffer } from "@/lib/bookings";
import { buyPayableAmount } from "@/products/buyPrice";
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
  offer: BookingOffer | "mixed" | null;
  days: number | null;
  lines: LineQuote[];
  /** Sum of stored product and combo deposits. Null when none of those records store an amount. */
  securityDeposit: number | null;
  /** GST on priced lines from each product or combo percent. Null until every line has a price. */
  gst: number | null;
  total: number | null;
  complete: boolean;
};

/** Cart lines do not store offer. Product mode is the offer. A combo line is rent. */
export function cartLineOffer(line: CartLine, catalog: RentalCatalog): BookingOffer | null {
  if (line.comboId) return catalog.combos.some((combo) => combo.id === line.comboId) ? "rent" : null;
  if (!line.productId) return null;
  const product = catalog.products.find((item) => item.id === line.productId);
  return product?.mode ?? null;
}

/** One booking is buy or rent. Mixed lines, or a line missing from the catalogue, stay unset. */
export function cartOffer(lines: CartLine[], catalog: RentalCatalog): BookingOffer | "mixed" | null {
  if (lines.length === 0) return null;
  const offers = lines.map((line) => cartLineOffer(line, catalog));
  if (offers.some((offer) => offer == null)) return null;
  const unique = new Set(offers);
  if (unique.size > 1) return "mixed";
  return offers[0] ?? null;
}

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

/** Payable rental total for every member at quantity 1. Null when any member has no price for `days`. */
export function collectionRentalAmount(products: Product[], days: number): number | null {
  if (products.length === 0) return null;
  let total = 0;
  for (const product of products) {
    const amount = rentalAmountForDays(offeredDayPrices(product.dayPrices), days);
    if (amount == null) return null;
    total += amount;
  }
  return total;
}

/** Combo and product lines share this shape. Combo uses its own fields, never member sums. */
function pricedCatalogItem(line: CartLine, catalog: RentalCatalog): {
  key: string;
  dayPrices?: DayPrice[];
  securityDeposit?: number;
  gst?: number;
} | undefined {
  if (line.comboId) {
    const combo = catalog.combos.find((item) => item.id === line.comboId);
    if (!combo) return undefined;
    return { key: `combo:${combo.id}`, dayPrices: combo.dayPrices, securityDeposit: combo.securityDeposit, gst: combo.gst };
  }
  if (!line.productId) return undefined;
  const product = catalog.products.find((item) => item.id === line.productId);
  if (!product) return undefined;
  return { key: `product:${product.id}`, dayPrices: product.dayPrices, securityDeposit: product.securityDeposit, gst: product.gst };
}

function lineRows(line: CartLine, catalog: RentalCatalog): DayPrice[] {
  return offeredDayPrices(pricedCatalogItem(line, catalog)?.dayPrices);
}

/** Display name for a product or combo cart line. Checkout and inquiry use this so combo lines are not dropped. */
export function cartLineCatalogName(line: CartLine, catalog: RentalCatalog): string {
  if (line.comboId) {
    return catalog.combos.find((item) => item.id === line.comboId)?.name ?? line.comboId;
  }
  if (line.productId) {
    return catalog.products.find((item) => item.id === line.productId)?.name ?? line.productId;
  }
  return "Cart line";
}

function quoteBuyLine(line: CartLine, catalog: RentalCatalog): LineQuote {
  if (!line.productId) return { lineId: line.id, amount: null, note: "This line has no buy price." };
  const product = catalog.products.find((item) => item.id === line.productId);
  if (!product?.buyPrice) return { lineId: line.id, amount: null, note: "No buy price is set for this product." };
  return { lineId: line.id, amount: buyPayableAmount(product.buyPrice) * line.quantity, note: "" };
}

export function quoteCartLine(
  line: CartLine,
  days: number | null,
  catalog: RentalCatalog,
  offer: BookingOffer | "" = "",
): LineQuote {
  if (offer === "buy") return quoteBuyLine(line, catalog);
  if (days == null) {
    return { lineId: line.id, amount: null, note: "Choose an end date after the start date." };
  }
  const rows = lineRows(line, catalog);
  const unit = rentalAmountForDays(rows, days);
  if (unit == null) {
    return { lineId: line.id, amount: null, note: `No rental price is set for ${days} days.` };
  }
  return { lineId: line.id, amount: unit * line.quantity, note: "" };
}

/**
 * Docs `features/products.md` security-deposit.
 * Catalogue `securityDeposit` is not the charged amount.
 * 0 → 0; 1–2500 → 1000; 2501–4000 → 1500; 4001–5000 → 2000; 5001+ → 3000.
 * Inclusive whole rupees. Override lines stay out of the table (see chargedSecurityDeposit).
 */
export function securityFromRentalTotal(rental: number): number {
  const amount = Math.round(rental);
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (amount <= 2500) return 1000;
  if (amount <= 4000) return 1500;
  if (amount <= 5000) return 2000;
  return 3000;
}

/**
 * Table input is rental of lines without `securityOverride`. Charged = table + overrides.
 * Null until every line has a rental amount.
 */
export function chargedSecurityDeposit(
  quoted: { amount: number | null }[],
  overrides: (number | undefined)[] = [],
): number | null {
  if (quoted.length === 0 || quoted.some((line) => line.amount == null)) return null;
  let tableRental = 0;
  let overrideSum = 0;
  quoted.forEach((line, index) => {
    const override = overrides[index];
    if (typeof override === "number") overrideSum += override;
    else tableRental += line.amount ?? 0;
  });
  return securityFromRentalTotal(tableRental) + overrideSum;
}

function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/** GST on a rental amount. Stored `gst` is an integer percent 0–100. Missing or 0 adds nothing. */
export function gstOnAmount(amount: number, gstPercent: number | undefined): number {
  if (typeof gstPercent !== "number" || gstPercent <= 0) return 0;
  return roundMoney((amount * gstPercent) / 100);
}

/**
 * GST on every priced line from that product or combo’s stored percent.
 * A combo line uses that combo’s `gst`, not member rates. Null until every line has a rental price.
 */
export function cartGst(lines: CartLine[], quoted: LineQuote[], catalog: RentalCatalog): number | null {
  if (quoted.length === 0 || quoted.some((line) => line.amount == null)) return null;
  let sum = 0;
  for (const line of lines) {
    const priced = quoted.find((item) => item.lineId === line.id);
    if (priced?.amount == null) return null;
    sum += gstOnAmount(priced.amount, pricedCatalogItem(line, catalog)?.gst);
  }
  return roundMoney(sum);
}

/** Prices the cart from cart/config.offer. Catalogue mode is not the cart mode. */
export function quoteCart(
  lines: CartLine[],
  start: string,
  end: string,
  catalog: RentalCatalog,
  offer: BookingOffer | "",
): CartQuote {
  if (offer !== "buy" && offer !== "rent") {
    const quoted = lines.map((line) => ({
      lineId: line.id,
      amount: null,
      note: "Cart offer is not set.",
    }));
    return { offer: null, days: null, lines: quoted, securityDeposit: null, gst: null, total: null, complete: false };
  }
  if (offer === "buy") {
    const quoted = lines.map((line) => quoteBuyLine(line, catalog));
    const complete = quoted.length > 0 && quoted.every((line) => line.amount != null);
    const sale = complete ? quoted.reduce((sum, line) => sum + (line.amount ?? 0), 0) : null;
    const gst = cartGst(lines, quoted, catalog);
    const total = sale == null ? null : sale + (gst ?? 0);
    return { offer, days: null, lines: quoted, securityDeposit: null, gst, total, complete };
  }
  const days = rentalDays(start, end);
  const quoted = lines.map((line) => quoteCartLine(line, days, catalog, offer));
  const complete = quoted.length > 0 && quoted.every((line) => line.amount != null);
  const rental = complete ? quoted.reduce((sum, line) => sum + (line.amount ?? 0), 0) : null;
  const securityDeposit = chargedSecurityDeposit(quoted);
  const gst = cartGst(lines, quoted, catalog);
  const total = rental == null ? null : rental + (securityDeposit ?? 0) + (gst ?? 0);
  return { offer, days, lines: quoted, securityDeposit, gst, total, complete };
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
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}
