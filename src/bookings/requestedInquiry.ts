import { doc, setDoc } from "firebase/firestore";
import type { DayPrice } from "@/config/catalog";
import { cartDayTimestamp, mintNanoId, productAllowsOffer, productSizes, type CartLine } from "@/cart/cart";
import { officeHourDeliveryOk, officeHourRangeOk, officeHoursRangeLabel } from "@/cart/officeHours";
import { cartSecurityDeposit, quoteCart, type RentalCatalog } from "@/cart/rentalPrice";
import type { BookingDayPrice, BookingHandover, BookingItem, BookingOffer, BuyTotalPrices, RentTotalPrices } from "@/lib/bookings";
import { getFirebaseFirestore } from "@/lib/firebase";

export type RequestedInquiryInput = {
  customerId: string;
  authUid: string;
  lines: CartLine[];
  offer: BookingOffer | "";
  deliveryDate: string;
  pickupDate: string;
  deliveryTime: string;
  pickupTime: string;
  handover: BookingHandover;
  catalog: RentalCatalog;
  /** From callable `quoteDelivery` on `home_delivery`. Store pickup uses 0 and omits `km`. */
  delivery: number;
  pickup: number;
  km?: number;
};

type RequestedBookingBase = {
  id: string;
  type: "online";
  source: "payment gateway";
  offer: BookingOffer;
  handover: BookingHandover;
  km?: number;
  customerId: string;
  items: BookingItem[];
  deliveryDate: string;
  status: "requested";
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type RequestedRentWrite = RequestedBookingBase & {
  offer: "rent";
  pickupDate: string;
  days: number;
  totalPrices: RentTotalPrices;
};

export type RequestedBuyWrite = RequestedBookingBase & {
  offer: "buy";
  totalPrices: BuyTotalPrices;
};

export type RequestedBookingWrite = RequestedRentWrite | RequestedBuyWrite;

export type RequestedAuditWrite = {
  id: string;
  eventType: "requested";
  audience: ["customer", "admin"];
  customerId: string;
  at: string;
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

function lockedItem(line: CartLine, catalog: RentalCatalog, offer: BookingOffer): BookingItem | null {
  if (line.comboId) {
    if (offer !== "rent") return null;
    const combo = catalog.combos.find((item) => item.id === line.comboId);
    if (!combo) return null;
    const item: BookingItem = { comboId: combo.id, qty: line.quantity, offer: "rent" };
    if (typeof combo.securityDeposit === "number") item.securityDeposit = combo.securityDeposit;
    const dayPrices = lockedDayPrices(combo.dayPrices);
    if (dayPrices) item.dayPrices = dayPrices;
    return item;
  }
  if (!line.productId) return null;
  const product = catalog.products.find((item) => item.id === line.productId);
  if (!product || !productAllowsOffer(product, offer)) return null;
  const sizes = productSizes(product);
  if (sizes.length > 0 && (!line.size || !sizes.includes(line.size))) return null;
  const item: BookingItem = { productId: product.id, qty: line.quantity, offer };
  if (sizes.length > 0 && line.size) item.size = line.size;
  if (offer === "rent") {
    if (typeof product.securityDeposit === "number") item.securityDeposit = product.securityDeposit;
    const dayPrices = lockedDayPrices(product.dayPrices);
    if (dayPrices) item.dayPrices = dayPrices;
  }
  return item;
}

/**
 * Delivery and pickup come from `quoteDelivery` (`home_delivery`) or 0 (`store_pickup`).
 * No GST on those legs. Rent amount is rental + delivery + pickup + security.
 * Buy amount is sale + delivery. Buy omits pickupDate, days, pickup, and security.
 */
export function requestedInquiryPayload(input: RequestedInquiryInput): {
  booking: RequestedBookingWrite;
  audit: RequestedAuditWrite;
} | { error: string } {
  if (!input.customerId || !input.authUid) return { error: "Sign in before Request Booking." };
  if (input.lines.length === 0) return { error: "Add a cart line before Request Booking." };
  if (input.lines.length > 8) return { error: "A booking can hold at most 8 lines." };
  const offer = input.offer;
  if (offer !== "buy" && offer !== "rent") return { error: "Cart offer is not set." };
  const quote = quoteCart(input.lines, input.deliveryDate, input.pickupDate, input.catalog, offer);
  if (!quote.complete) {
    return { error: offer === "buy" ? "Every cart line needs a buy price." : "Every cart line needs a rental price for these dates." };
  }
  if (input.handover !== "home_delivery" && input.handover !== "store_pickup") {
    return { error: "Choose Home delivery or Store Pickup." };
  }
  const items = input.lines.map((line) => lockedItem(line, input.catalog, offer));
  if (items.some((item) => item == null)) return { error: "A cart line is missing from the catalogue." };
  if (!(input.delivery >= 0) || !Number.isFinite(input.delivery)) {
    return { error: "Delivery could not be quoted." };
  }
  if (offer === "rent" && (!(input.pickup >= 0) || !Number.isFinite(input.pickup))) {
    return { error: "Pickup could not be quoted." };
  }
  if (input.handover === "home_delivery" && (input.km == null || !(input.km >= 0))) {
    return { error: "Delivery distance could not be quoted." };
  }
  const delivery = input.delivery;
  const at = inquiryTimestamp();
  const bookingId = mintNanoId();
  const auditId = mintNanoId();
  const audit: RequestedAuditWrite = {
    id: auditId,
    eventType: "requested",
    audience: ["customer", "admin"],
    customerId: input.customerId,
    at,
  };

  if (offer === "buy") {
    if (!officeHourDeliveryOk(input.deliveryTime)) {
      return { error: `Choose a delivery time during office hours, ${officeHoursRangeLabel()}.` };
    }
    const deliveryDate = cartDayTimestamp(input.deliveryDate, input.deliveryTime);
    if (!deliveryDate) return { error: "Choose a delivery date." };
    const sale = quote.lines.reduce((sum, line) => sum + (line.amount ?? 0), 0);
    return {
      booking: {
        id: bookingId,
        type: "online",
        source: "payment gateway",
        offer: "buy",
        handover: input.handover,
        ...(input.handover === "home_delivery" && input.km != null ? { km: input.km } : {}),
        customerId: input.customerId,
        items: items as BookingItem[],
        deliveryDate,
        totalPrices: {
          amount: sale + delivery,
          delivery,
          sale,
        },
        status: "requested",
        createdBy: input.authUid,
        createdAt: at,
        updatedAt: at,
      },
      audit,
    };
  }

  if (quote.days == null) return { error: "Every cart line needs a rental price for these dates." };
  if (!officeHourRangeOk(input.deliveryDate, input.deliveryTime, input.pickupDate, input.pickupTime)) {
    return { error: `Choose delivery and pickup times during office hours, ${officeHoursRangeLabel()}.` };
  }
  const deliveryDate = cartDayTimestamp(input.deliveryDate, input.deliveryTime);
  const pickupDate = cartDayTimestamp(input.pickupDate, input.pickupTime);
  if (!deliveryDate || !pickupDate) return { error: "Choose delivery and pickup dates." };
  const rental = quote.lines.reduce((sum, line) => sum + (line.amount ?? 0), 0);
  const security = cartSecurityDeposit(input.lines, input.catalog) ?? 0;
  const pickup = input.pickup;
  return {
    booking: {
      id: bookingId,
      type: "online",
      source: "payment gateway",
      offer: "rent",
      handover: input.handover,
      ...(input.handover === "home_delivery" && input.km != null ? { km: input.km } : {}),
      customerId: input.customerId,
      items: items as BookingItem[],
      deliveryDate,
      pickupDate,
      days: quote.days,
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
    audit,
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
