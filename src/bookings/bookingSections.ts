/** Query `section=` values for the customer booking desk. */
export const BOOKING_SECTIONS = [
  "status",
  "dates",
  "customer",
  "products",
  "prices_total",
  "delivery_pickup",
  "payment",
  "invoice",
  "events",
] as const;

export type BookingSection = (typeof BOOKING_SECTIONS)[number];

export function asBookingSection(value: string | null): BookingSection | "" {
  if (value === "audit_events") return "events";
  return BOOKING_SECTIONS.includes(value as BookingSection) ? (value as BookingSection) : "";
}
