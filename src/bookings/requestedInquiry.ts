import { doc, setDoc } from "firebase/firestore";
import type { DayPrice } from "@/config/catalog";
import { cartDayTimestamp, mintNanoId, productSizes, type CartLine } from "@/cart/cart";
import { officeHourRangeOk, officeHoursRangeLabel } from "@/cart/officeHours";
import { cartSecurityDeposit, quoteCart, type RentalCatalog } from "@/cart/rentalPrice";
import type { BookingDayPrice, BookingItem, BookingTotalPrices } from "@/lib/bookings";
import { getFirebaseFirestore } from "@/lib/firebase";
import { handoverLabel, type EnquiryHandover } from "@/lib/newCustomerForm";

export type RequestedInquiryInput = {
  customerId: string;
  authUid: string;
  lines: CartLine[];
  deliveryDate: string;
  pickupDate: string;
  deliveryTime: string;
  pickupTime: string;
  handover: EnquiryHandover;
  catalog: RentalCatalog;
};

export type RequestedBookingWrite = {
  id: string;
  type: "online";
  source: "payment gateway";
  customerId: string;
  items: BookingItem[];
  deliveryDate: string;
  pickupDate: string;
  days: number;
  totalPrices: BookingTotalPrices;
  status: "requested";
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type RequestedAuditWrite = {
  id: string;
  eventType: "requested";
  audience: ["customer", "admin"];
  customerId: string;
  at: string;
  customerNotes: string;
};

function inquiryTimestamp(): string {
  return new Date().toISOString();
}

function lockedDayPrices(rows: DayPrice[] | undefined): BookingDayPrice[] | undefined {
  if (!rows || rows.length === 0) return undefined;
  return rows.map((row) =>
    typeof row.discountedPrice === "number"
      ? { days: row.days, price: row.price, discountedPrice: row.discountedPrice }
      : { days: row.days, price: row.price },
  );
}

function lockedItem(line: CartLine, catalog: RentalCatalog): BookingItem | null {
  if (line.comboId) {
    const combo = catalog.combos.find((item) => item.id === line.comboId);
    if (!combo) return null;
    const item: BookingItem = { comboId: combo.id, qty: line.quantity };
    if (typeof combo.securityDeposit === "number") item.securityDeposit = combo.securityDeposit;
    const dayPrices = lockedDayPrices(combo.dayPrices);
    if (dayPrices) item.dayPrices = dayPrices;
    return item;
  }
  if (!line.productId) return null;
  const product = catalog.products.find((item) => item.id === line.productId);
  if (!product) return null;
  const sizes = productSizes(product);
  if (sizes.length > 0 && (!line.size || !sizes.includes(line.size))) return null;
  const item: BookingItem = { productId: product.id, qty: line.quantity };
  if (sizes.length > 0 && line.size) item.size = line.size;
  if (typeof product.securityDeposit === "number") item.securityDeposit = product.securityDeposit;
  const dayPrices = lockedDayPrices(product.dayPrices);
  if (dayPrices) item.dayPrices = dayPrices;
  return item;
}

/**
 * Online delivery and pickup stay parked. Required `totalPrices` still stores
 * those keys; 0 is not a quoted delivery fee. Amount is rental + security.
 */
export function requestedInquiryPayload(input: RequestedInquiryInput): {
  booking: RequestedBookingWrite;
  audit: RequestedAuditWrite;
} | { error: string } {
  if (!input.customerId || !input.authUid) return { error: "Sign in before Request Booking." };
  if (input.lines.length === 0) return { error: "Add a cart line before Request Booking." };
  if (input.lines.length > 8) return { error: "A booking can hold at most 8 lines." };
  const days = quoteCart(input.lines, input.deliveryDate, input.pickupDate, input.catalog);
  if (!days.complete || days.days == null) return { error: "Every cart line needs a rental price for these dates." };
  if (input.handover !== "home_delivery" && input.handover !== "store_pickup") {
    return { error: "Choose Home delivery or Store Pickup." };
  }
  if (!officeHourRangeOk(input.deliveryDate, input.deliveryTime, input.pickupDate, input.pickupTime)) {
    return { error: `Choose delivery and pickup times during office hours, ${officeHoursRangeLabel()}.` };
  }
  const deliveryDate = cartDayTimestamp(input.deliveryDate, input.deliveryTime);
  const pickupDate = cartDayTimestamp(input.pickupDate, input.pickupTime);
  if (!deliveryDate || !pickupDate) return { error: "Choose delivery and pickup dates." };
  const items = input.lines.map((line) => lockedItem(line, input.catalog));
  if (items.some((item) => item == null)) return { error: "A cart line is missing from the catalogue." };
  const rental = days.lines.reduce((sum, line) => sum + (line.amount ?? 0), 0);
  const security = cartSecurityDeposit(input.lines, input.catalog) ?? 0;
  const delivery = 0;
  const pickup = 0;
  const at = inquiryTimestamp();
  const bookingId = mintNanoId();
  const auditId = mintNanoId();
  return {
    booking: {
      id: bookingId,
      type: "online",
      source: "payment gateway",
      customerId: input.customerId,
      items: items as BookingItem[],
      deliveryDate,
      pickupDate,
      days: days.days,
      totalPrices: {
        amount: rental + delivery + pickup + security,
        delivery,
        pickup,
        rental,
        security,
      },
      status: "requested",
      createdBy: input.authUid,
      createdAt: at,
      updatedAt: at,
    },
    audit: {
      id: auditId,
      eventType: "requested",
      audience: ["customer", "admin"],
      customerId: input.customerId,
      at,
      customerNotes: handoverLabel(input.handover),
    },
  };
}

/** Signed-in customer create. Writes requested, then the requested audit. Does not write pending. */
export async function createRequestedInquiry(input: RequestedInquiryInput): Promise<{ bookingId: string } | { error: string }> {
  const payload = requestedInquiryPayload(input);
  if ("error" in payload) return payload;
  const db = getFirebaseFirestore();
  await setDoc(doc(db, "bookings", payload.booking.id), payload.booking);
  await setDoc(doc(db, "bookings", payload.booking.id, "audits", payload.audit.id), payload.audit);
  return { bookingId: payload.booking.id };
}
