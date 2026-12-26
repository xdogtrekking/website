/** Query `section=` values for the customer booking desk. */
export const BOOKING_SECTIONS = [
  "status",
  "dates",
  "customer",
  "products",
  "prices_total",
  "payment",
  "invoice",
  "audit_events",
] as const;

export type BookingSection = (typeof BOOKING_SECTIONS)[number];

export function asBookingSection(value: string | null): BookingSection | "" {
  return BOOKING_SECTIONS.includes(value as BookingSection) ? (value as BookingSection) : "";
}
