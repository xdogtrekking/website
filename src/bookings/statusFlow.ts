import type { IconName } from "@/components/icons";
import type { BookingStatus } from "@/lib/bookings";

export type StatusFlowKind = "online" | "offline";

export type StatusDetail = {
  id: BookingStatus;
  label: string;
  icon: IconName;
  summary: string;
  online: string;
  offline: string;
  transitions: { to: BookingStatus; when: string; kinds: StatusFlowKind[] }[];
};

/** Display-only booking status reference. Does not change booking writes. */
export const BOOKING_STATUS_DETAILS: StatusDetail[] = [
  {
    id: "pending",
    label: "Pending",
    icon: "calendar",
    summary: "The booking exists and is waiting for the next step.",
    online: "Send Inquiry creates the booking as pending. Inquiry photos come next. Pay stays closed.",
    offline: "Staff create the booking as pending. There is no payment gateway on this path.",
    transitions: [
      { to: "ready", when: "Ops finish inquiry photos and set ready.", kinds: ["online"] },
      { to: "confirmed", when: "A human confirms after the txn-photo audit.", kinds: ["offline"] },
    ],
  },
  {
    id: "ready",
    label: "Ready",
    icon: "show",
    summary: "Online inquiry is complete. Checkout can start.",
    online: "The customer can start pay. createCheckout runs only on a ready booking.",
    offline: "Offline bookings skip ready.",
    transitions: [
      { to: "confirmed", when: "Payment succeeds.", kinds: ["online"] },
      { to: "failed", when: "Payment fails. Failed is a dead-end.", kinds: ["online"] },
    ],
  },
  {
    id: "failed",
    label: "Failed",
    icon: "close",
    summary: "Online payment failed. The booking stays failed.",
    online: "Pay fail sets failed. A later payment retry does not change this status.",
    offline: "Offline bookings skip failed.",
    transitions: [],
  },
  {
    id: "confirmed",
    label: "Confirmed",
    icon: "receipt",
    summary: "Payment is verified and the rental dates are held.",
    online: "The payment webhook sets confirmed after a successful payment.",
    offline: "A human sets confirmed and records one offline payment.",
    transitions: [
      { to: "delivered", when: "The gear is handed over.", kinds: ["online", "offline"] },
      { to: "cancelled", when: "The customer cancels before delivery.", kinds: ["online", "offline"] },
      { to: "refunded", when: "Ops cannot fulfil the booking.", kinds: ["online", "offline"] },
    ],
  },
  {
    id: "delivered",
    label: "Delivered",
    icon: "map-pin",
    summary: "The gear is with the customer.",
    online: "Staff mark delivered when the balance is taken at handover.",
    offline: "Staff mark delivered when the balance is taken at handover.",
    transitions: [{ to: "returned", when: "The gear comes back on the pickup date.", kinds: ["online", "offline"] }],
  },
  {
    id: "returned",
    label: "Returned",
    icon: "backpack",
    summary: "The rental gear is back.",
    online: "The reverse leg on the pickup date moves the booking to returned.",
    offline: "The reverse leg on the pickup date moves the booking to returned.",
    transitions: [],
  },
  {
    id: "cancelled",
    label: "Cancelled",
    icon: "delete",
    summary: "The booking was cancelled from confirmed, before delivery.",
    online: "Cancel is allowed only while the booking is confirmed and not yet delivered.",
    offline: "Cancel is allowed only while the booking is confirmed and not yet delivered.",
    transitions: [],
  },
  {
    id: "refunded",
    label: "Refunded",
    icon: "copy",
    summary: "Ops could not fulfil the booking.",
    online: "Refunded is used when the booking cannot be fulfilled.",
    offline: "Refunded is used when the booking cannot be fulfilled.",
    transitions: [],
  },
];

export const ONLINE_FLOW: BookingStatus[] = [
  "pending",
  "ready",
  "confirmed",
  "delivered",
  "returned",
];

export const ONLINE_BRANCHES: { from: BookingStatus; to: BookingStatus }[] = [
  { from: "ready", to: "failed" },
  { from: "confirmed", to: "cancelled" },
  { from: "confirmed", to: "refunded" },
];

export const OFFLINE_FLOW: BookingStatus[] = ["pending", "confirmed", "delivered", "returned"];

export const OFFLINE_BRANCHES: { from: BookingStatus; to: BookingStatus }[] = [
  { from: "confirmed", to: "cancelled" },
  { from: "confirmed", to: "refunded" },
];

export function statusDetail(id: BookingStatus): StatusDetail {
  const detail = BOOKING_STATUS_DETAILS.find((row) => row.id === id);
  if (!detail) throw new Error("Unknown booking status");
  return detail;
}
