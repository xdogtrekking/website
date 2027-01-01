import { formatClock12FromStamp, formatOrdinalDate, formatTableWhen } from "@/lib/clock";
import {
  AUDIT_EVENT_TYPES,
  BOOKING_STATUSES,
  type AuditEventType,
  type BookingAudit,
  type BookingAuditAsset,
  type BookingDayPrice,
  type BookingDoc,
  type BookingHandover,
  type BookingItem,
  type BookingOffer,
  type BookingPayment,
  type BookingRefund,
  type BookingSource,
  type BookingStatus,
  type BookingType,
  type BuyTotalPrices,
  type RefundChoice,
  type RentTotalPrices,
} from "./types";

const TYPES: BookingType[] = ["online", "offline"];
const SOURCES: BookingSource[] = ["cart", "bookings", "payment gateway"];
const HANDOVERS: BookingHandover[] = ["home_delivery", "store_pickup"];
const STATUSES: BookingStatus[] = BOOKING_STATUSES;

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

function offerFrom(value: unknown): BookingOffer | null {
  return value === "buy" || value === "rent" ? value : null;
}

function itemFrom(value: unknown, bookingOffer: BookingOffer): BookingItem | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const qty = row.qty;
  if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1) return null;
  const productId = text(row.productId);
  const comboId = text(row.comboId);
  if (Boolean(productId) === Boolean(comboId)) return null;
  const storedOffer = offerFrom(row.offer);
  // Bookings written before offer was required are rent. A stored line offer must match the booking.
  const offer = storedOffer ?? (bookingOffer === "rent" && row.offer == null ? "rent" : null);
  if (offer !== bookingOffer) return null;
  if (bookingOffer === "buy" && (row.securityDeposit != null || row.securityOverride != null || row.dayPrices != null)) {
    return null;
  }
  const item: BookingItem = { qty, offer };
  if (productId) item.productId = productId;
  else item.comboId = comboId;
  const size = text(row.size);
  if (size) item.size = size;
  if (bookingOffer === "rent") {
    const securityDeposit = money(row.securityDeposit);
    if (securityDeposit != null) item.securityDeposit = securityDeposit;
    const securityOverride = money(row.securityOverride);
    if (
      row.securityOverride != null &&
      (securityOverride == null || !Number.isInteger(securityOverride))
    ) {
      return null;
    }
    if (securityOverride != null) item.securityOverride = securityOverride;
    const dayPrices = dayPricesFrom(row.dayPrices);
    if (dayPrices) item.dayPrices = dayPrices;
  }
  return item;
}

export function bookingFromData(id: string, data: Record<string, unknown>): BookingDoc | null {
  const type = TYPES.includes(data.type as BookingType) ? (data.type as BookingType) : null;
  const source = SOURCES.includes(data.source as BookingSource) ? (data.source as BookingSource) : null;
  const handover = HANDOVERS.includes(data.handover as BookingHandover) ? (data.handover as BookingHandover) : null;
  const status = STATUSES.includes(data.status as BookingStatus) ? (data.status as BookingStatus) : null;
  const customerId = text(data.customerId);
  const storedOffer = offerFrom(data.offer);
  const offer = storedOffer ?? (data.offer == null ? "rent" : null);
  if (!type || !source || !status || !customerId || !offer) return null;
  if (offer === "buy" && status === "returned") return null;
  const items = Array.isArray(data.items) ? data.items.flatMap((row) => {
    const item = itemFrom(row, offer);
    return item ? [item] : [];
  }) : [];
  if (items.length === 0 || items.length !== (Array.isArray(data.items) ? data.items.length : 0)) return null;
  const deliveryDate = text(data.deliveryDate);
  if (!deliveryDate) return null;
  const payment = paymentFrom(data.payment);
  const refund = refundFrom(data.refund);
  const invoice = text(data.invoice);
  if (offer === "buy") {
    const totalPrices = buyTotalPricesFrom(data.totalPrices);
    if (!totalPrices) return null;
    const booking: BookingDoc = {
      id: text(data.id) || id,
      type,
      source,
      offer: "buy",
      customerId,
      items,
      deliveryDate,
      totalPrices,
      status,
      createdAt: text(data.createdAt),
      updatedAt: text(data.updatedAt),
    };
    if (payment) booking.payment = payment;
    if (refund) booking.refund = refund;
    if (invoice) booking.invoice = invoice;
    if (handover) booking.handover = handover;
    const km = money(data.km);
    if (km != null) booking.km = km;
    return booking;
  }
  const days = data.days;
  const totalPrices = rentTotalPricesFrom(data.totalPrices);
  const pickupDate = text(data.pickupDate);
  if (typeof days !== "number" || !Number.isInteger(days) || days < 1) return null;
  if (!totalPrices || !pickupDate) return null;
  const booking: BookingDoc = {
    id: text(data.id) || id,
    type,
    source,
    offer: "rent",
    customerId,
    items,
    deliveryDate,
    pickupDate,
    days,
    totalPrices,
    status,
    createdAt: text(data.createdAt),
    updatedAt: text(data.updatedAt),
  };
  if (payment) booking.payment = payment;
  if (refund) booking.refund = refund;
  if (invoice) booking.invoice = invoice;
  if (handover) booking.handover = handover;
  const km = money(data.km);
  if (km != null) booking.km = km;
  return booking;
}

export function bookingHandoverLabel(value: BookingHandover): "Home delivery" | "Store Pickup" {
  return value === "home_delivery" ? "Home delivery" : "Store Pickup";
}

function paymentFrom(value: unknown): BookingPayment | undefined {
  if (!value || typeof value !== "object") return undefined;
  const row = value as Record<string, unknown>;
  const method = text(row.method);
  const amount = money(row.amount);
  const recordedBy = text(row.recordedBy);
  const recordedAt = text(row.recordedAt);
  if (!method || amount == null || !recordedBy || !recordedAt) return undefined;
  if (!["offline", "upi", "credit_card", "debit_card", "online"].includes(method)) return undefined;
  const payment: BookingPayment = {
    method: method as BookingPayment["method"],
    amount,
    recordedBy,
    recordedAt,
  };
  const externalId = text(row.externalId);
  const auditId = text(row.auditId);
  if (externalId) payment.externalId = externalId;
  if (auditId) payment.auditId = auditId;
  return payment;
}

function refundFrom(value: unknown): BookingRefund | undefined {
  if (!value || typeof value !== "object") return undefined;
  const row = value as Record<string, unknown>;
  const amount = money(row.amount);
  if (amount == null) return undefined;
  const refund: BookingRefund = { amount };
  const externalId = text(row.externalId);
  const auditId = text(row.auditId);
  if (externalId) refund.externalId = externalId;
  if (auditId) refund.auditId = auditId;
  return refund;
}

function asEventType(value: unknown): AuditEventType | null {
  return AUDIT_EVENT_TYPES.includes(value as AuditEventType) ? (value as AuditEventType) : null;
}

function asRefundType(value: unknown): RefundChoice | null {
  return value === "none" || value === "partial" || value === "full" ? value : null;
}

function audienceFrom(value: unknown): Array<"customer" | "admin"> | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 2) return null;
  const rows: Array<"customer" | "admin"> = [];
  for (const item of value) {
    if (item !== "customer" && item !== "admin") return null;
    rows.push(item);
  }
  return rows;
}

function auditAssetFrom(value: unknown): BookingAuditAsset | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (text(row.type) !== "photo") return null;
  const url = text(row.url);
  if (!url) return null;
  return { type: "photo", url };
}

export function auditFromData(id: string, data: Record<string, unknown>): BookingAudit | null {
  const eventType = asEventType(data.eventType);
  const audience = audienceFrom(data.audience);
  const customerId = text(data.customerId);
  const at = text(data.at);
  if (!eventType || !audience || !customerId || !at) return null;
  const audit: BookingAudit = {
    id: text(data.id) || id,
    eventType,
    audience,
    customerId,
    at,
  };
  const customerNotes = text(data.customerNotes);
  if (customerNotes) audit.customerNotes = customerNotes;
  const refundType = asRefundType(data.refundType);
  if (refundType) {
    audit.refundType = refundType;
    if (refundType !== "none") {
      const refundAmount = money(data.refundAmount);
      if (refundAmount != null) audit.refundAmount = refundAmount;
    }
  }
  if (Array.isArray(data.assets) && data.assets.length > 0) {
    const assets = data.assets.flatMap((row) => {
      const asset = auditAssetFrom(row);
      return asset ? [asset] : [];
    });
    if (assets.length > 0) audit.assets = assets;
  }
  return audit;
}

export function bookingDetailHref(id: string, section?: string): string {
  const params = new URLSearchParams({ id });
  if (section) params.set("section", section);
  return `/bookings/detail/?${params.toString()}`;
}

export function bookingAuditsHref(id: string): string {
  return bookingDetailHref(id, "events");
}

export function isBookingId(value: string): boolean {
  return /^[A-Za-z0-9]+$/.test(value);
}

function rentTotalPricesFrom(value: unknown): RentTotalPrices | null {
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

function buyTotalPricesFrom(value: unknown): BuyTotalPrices | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const amount = money(row.amount);
  const delivery = money(row.delivery);
  const sale = money(row.sale);
  if (amount == null || delivery == null || sale == null) return null;
  if (row.pickup != null || row.rental != null || row.security != null) return null;
  if (amount !== sale + delivery) return null;
  return { amount, delivery, sale };
}

export function bookingDay(iso: string): string {
  const date = iso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return iso || "—";
  const [year, month, day] = date.split("-").map(Number);
  return formatOrdinalDate(year ?? 0, month ?? 0, day ?? 0) || iso || "—";
}

/** Clock time from a booking ISO-8601 stamp. Date stays the stored calendar day. */
export function bookingTime(iso: string): string {
  return formatClock12FromStamp(iso);
}

export function bookingWhen(iso: string): string {
  const date = iso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return iso || "—";
  const [year, month, day] = date.split("-").map(Number);
  return formatTableWhen(year ?? 0, month ?? 0, day ?? 0, Number(iso.slice(11, 13)), Number(iso.slice(14, 16))) || bookingDay(iso);
}
