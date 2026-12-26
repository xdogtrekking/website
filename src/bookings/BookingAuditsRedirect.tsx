"use client";

import { useSearchParams } from "next/navigation";
import { PathRedirect } from "@/products/PathRedirect";
import { bookingAuditsHref, isBookingId } from "@/lib/bookings";

/** Old audits URLs land on the booking desk, scrolled to Audit Events. */
export function BookingAuditsRedirect() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const href = isBookingId(id) ? bookingAuditsHref(id) : "/bookings/";
  return <PathRedirect href={href} />;
}
