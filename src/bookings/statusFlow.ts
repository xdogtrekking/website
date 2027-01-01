import type { IconName } from "@/components/icons";
import { BOOKING_STATUSES, BOOKING_TYPES, type BookingStatus, type BookingType } from "@/lib/bookings";

export type StatusGuide = {
  meaning: string;
  inbound: string[];
  outbound: string[];
};

/** Locked schema order. Display only. Icons already used on this storefront. */
export const STATUS_ICONS: Record<BookingStatus, IconName> = {
  requested: "calendar",
  pending: "clock",
  confirmed: "check",
  delivered: "truck",
  returned: "return",
  completed: "check",
  cancelled: "ban",
};

/** Display-only status map from docs Booking status — FINAL. */
export const STATUS_GUIDE: Record<BookingStatus, StatusGuide> = {
  requested: {
    meaning:
      "Online only. Send Inquiry creates the booking. Offline bookings skip requested. requested → cancelled is direct; do not require pending.",
    inbound: ["Online: Send Inquiry"],
    outbound: ["pending, after ops stock check and photos", "cancelled (direct; do not require pending)"],
  },
  pending: {
    meaning:
      "Offline bookings start here when staff create them. Online bookings move here after ops sets pending. Payment is not confirmed.",
    inbound: ["Offline: staff create", "Online: requested"],
    outbound: ["confirmed, after payment", "cancelled"],
  },
  confirmed: {
    meaning:
      "Payment is verified and the dates are held. Online: payment-gateway success. Offline: a human confirms after payment evidence.",
    inbound: ["pending"],
    outbound: ["delivered", "cancelled"],
  },
  delivered: {
    meaning: "The gear has been handed over.",
    inbound: ["confirmed"],
    outbound: ["returned"],
  },
  returned: {
    meaning: "The gear is back after pickup.",
    inbound: ["delivered"],
    outbound: ["completed"],
  },
  completed: {
    meaning: "Terminal. The rental is finished.",
    inbound: ["returned"],
    outbound: ["None"],
  },
  cancelled: {
    meaning:
      "Terminal. Cancel is allowed from requested, pending, or confirmed only. requested → cancelled is direct. Delivered and returned bookings are not cancelled.",
    inbound: ["requested", "pending", "confirmed"],
    outbound: ["None"],
  },
};

export const ONLINE_TRAIL: BookingStatus[] = [
  "requested",
  "pending",
  "confirmed",
  "delivered",
  "returned",
  "completed",
];
export const OFFLINE_TRAIL: BookingStatus[] = ["pending", "confirmed", "delivered", "returned", "completed"];
export const BUY_ONLINE_TRAIL: BookingStatus[] = ["requested", "pending", "confirmed", "delivered", "completed"];
export const BUY_OFFLINE_TRAIL: BookingStatus[] = ["pending", "confirmed", "delivered", "completed"];
export const REQUESTED_CANCEL_TRAIL: BookingStatus[] = ["requested", "cancelled"];
export const PENDING_CANCEL_TRAIL: BookingStatus[] = ["pending", "cancelled"];
export const CONFIRMED_CANCEL_TRAIL: BookingStatus[] = ["confirmed", "cancelled"];

export function asBookingStatus(value: string | null): BookingStatus | "" {
  return BOOKING_STATUSES.includes(value as BookingStatus) ? (value as BookingStatus) : "";
}

export function asBookingType(value: string | null): BookingType | "" {
  return BOOKING_TYPES.includes(value as BookingType) ? (value as BookingType) : "";
}

export function asBookingOffer(value: string | null): "buy" | "rent" | "" {
  return value === "buy" || value === "rent" ? value : "";
}
