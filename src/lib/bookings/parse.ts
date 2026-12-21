import type { BookingDayPrice, BookingDoc, BookingItem, BookingSource, BookingStatus, BookingTotalPrices, BookingType } from "./types";

const TYPES: BookingType[] = ["online", "offline"];
const SOURCES: BookingSource[] = ["cart", "bookings", "payment gateway"];
const STATUSES: BookingStatus[] = [
  "pending",
  "ready",
  "failed",
  "confirmed",
  "delivered",
  "returned",
  "cancelled",
  "refunded",
];

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function money(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function dayPriceFrom(value: unknown): BookingDayPrice | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const days = row.days;
  const price = money(row.price);
  if (typeof days !== "number" || !Number.isInteger(days) || days < 1 || price == null) return null;
  const out: BookingDayPrice = { days, price };
  const discounted = money(row.discountedPrice);
  if (discounted != null) out.discountedPrice = discounted;
  return out;
}

function dayPricesFrom(value: unknown): BookingDayPrice[] | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const rows = value.flatMap((row) => {
    const parsed = dayPriceFrom(row);
    return parsed ? [parsed] : [];
  });
  return rows.length > 0 ? rows : undefined;
}

function itemFrom(value: unknown): BookingItem | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const qty = row.qty;
  if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1) return null;
  const productId = text(row.productId);
  const comboId = text(row.comboId);
  if (Boolean(productId) === Boolean(comboId)) return null;
  const item: BookingItem = { qty };
  if (productId) item.productId = productId;
  else item.comboId = comboId;
  const size = text(row.size);
  if (size) item.size = size;
  const securityDeposit = money(row.securityDeposit);
  if (securityDeposit != null) item.securityDeposit = securityDeposit;
  const dayPrices = dayPricesFrom(row.dayPrices);
  if (dayPrices) item.dayPrices = dayPrices;
  return item;
}

export function bookingFromData(id: string, data: Record<string, unknown>): BookingDoc | null {
  const type = TYPES.includes(data.type as BookingType) ? (data.type as BookingType) : null;
  const source = SOURCES.includes(data.source as BookingSource) ? (data.source as BookingSource) : null;
  const status = STATUSES.includes(data.status as BookingStatus) ? (data.status as BookingStatus) : null;
  const customerId = text(data.customerId);
  const items = Array.isArray(data.items) ? data.items.flatMap((row) => {
    const item = itemFrom(row);
    return item ? [item] : [];
  }) : [];
  const days = data.days;
  const totalPrices = totalPricesFrom(data);
  if (!type || !source || !status || !customerId || items.length === 0) return null;
  if (typeof days !== "number" || !Number.isInteger(days) || days < 1) return null;
  if (!totalPrices) return null;
  return {
    id: text(data.id) || id,
    type,
    source,
    customerId,
    items,
    deliveryDate: text(data.deliveryDate),
    pickupDate: text(data.pickupDate),
    days,
    totalPrices,
    status,
    createdAt: text(data.createdAt),
    updatedAt: text(data.updatedAt),
  };
}

function totalPricesFrom(data: Record<string, unknown>): BookingTotalPrices | null {
  const nested = pricesFrom(data.totalPrices);
  if (nested) return nested;
  const rental = money(data.totalRentalCost);
  const delivery = money(data.totalDeliveryCost);
  const pickup = money(data.totalPickupCost);
  const security = money(data.totalSecurityDeposit);
  const amount = money(data.total);
  if (rental == null || delivery == null || pickup == null || security == null || amount == null) return null;
  if (amount !== rental + delivery + pickup + security) return null;
  return { amount, delivery, pickup, rental, security };
}

function pricesFrom(value: unknown): BookingTotalPrices | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const amount = money(row.amount);
  const delivery = money(row.delivery);
  const pickup = money(row.pickup);
  const rental = money(row.rental);
  const security = money(row.security);
  if (amount == null || delivery == null || pickup == null || rental == null || security == null) return null;
  if (amount !== rental + delivery + pickup + security) return null;
  return { amount, delivery, pickup, rental, security };
}

export function bookingDay(iso: string): string {
  const date = iso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return iso || "—";
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
