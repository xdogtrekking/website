import type { IconName } from "@/components/icons";
import { BOOKING_STATUSES, BOOKING_TYPES, type BookingStatus, type BookingType } from "@/lib/bookings";

export type StatusGuide = {
  meaning: string;
  inbound: string[];
  outbound: string[];
};

/** Locked schema order. Display only. Same icons as the admin status trail. */
export const STATUS_ICONS: Record<BookingStatus, IconName> = {
  pending: "clock",
  ready: "document",
  failed: "alert",
  confirmed: "check",
  delivered: "truck",
  returned: "return",
  cancelled: "ban",
  refunded: "receipt",
};

/** Display-only status map. Copied from the admin status reference page. */
export const STATUS_GUIDE: Record<BookingStatus, StatusGuide> = {
  pending: {
    meaning:
      "The booking exists and payment is not confirmed. Online bookings start here on Send Inquiry. Offline bookings start here when staff create them.",
    inbound: ["Start of every booking"],
    outbound: [
      "Online: ready, after inquiry photos",
      "Offline: confirmed, after the txn-photo and a human confirm",
      "cancelled, direct from pending; no required fields",
    ],
  },
  ready: {
    meaning: "Online only. Inquiry photos are done and checkout is unlocked. Offline bookings skip ready.",
    inbound: ["Online: pending"],
    outbound: ["Online: confirmed on payment success", "Online: failed on payment failure"],
  },
  failed: {
    meaning:
      "Online only. Payment failed. This is a dead-end: a payment retry does not change the status. Offline bookings skip failed.",
    inbound: ["Online: ready"],
    outbound: ["None"],
  },
  confirmed: {
    meaning:
      "Payment is verified and the dates are held. Online: payment-gateway success. Offline: a human confirms after the txn-photo.",
    inbound: ["Online: ready", "Offline: pending"],
    outbound: [
      "delivered",
      "cancelled, from confirmed before delivery; optional assets and notes",
      "refunded, when ops cannot fulfil",
    ],
  },
  delivered: {
    meaning: "The gear has been handed over.",
    inbound: ["confirmed", "Admin override from returned"],
    outbound: ["returned"],
  },
  returned: {
    meaning: "The gear is back after pickup.",
    inbound: ["delivered"],
    outbound: ["Admin override to delivered"],
  },
  cancelled: {
    meaning:
      "Cancelled from pending, or from confirmed before delivery. Pending cancel is direct and needs no fields. Confirmed cancel may include optional assets and notes. A delivered booking is not cancelled; it comes back through return.",
    inbound: ["pending", "confirmed"],
    outbound: ["None"],
  },
  refunded: {
    meaning: "Ops cannot fulfil the booking.",
    inbound: ["confirmed"],
    outbound: ["None"],
  },
};

export const ONLINE_TRAIL: BookingStatus[] = ["pending", "ready", "confirmed", "delivered", "returned"];
export const ONLINE_FAIL_TRAIL: BookingStatus[] = ["ready", "failed"];
export const PENDING_CANCEL_TRAIL: BookingStatus[] = ["pending", "cancelled"];
export const CANCEL_REFUND_TRAIL: BookingStatus[] = ["confirmed", "cancelled", "refunded"];
export const OFFLINE_TRAIL: BookingStatus[] = ["pending", "confirmed", "delivered", "returned"];

export function asBookingStatus(value: string | null): BookingStatus | "" {
  return BOOKING_STATUSES.includes(value as BookingStatus) ? (value as BookingStatus) : "";
}

export function asBookingType(value: string | null): BookingType | "" {
  return BOOKING_TYPES.includes(value as BookingType) ? (value as BookingType) : "";
}
