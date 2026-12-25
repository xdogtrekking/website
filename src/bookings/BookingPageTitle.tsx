"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { bookingDetailHref, isBookingId } from "@/lib/bookings";
import listing from "@/app/listing.module.css";
import styles from "./CustomerBooking.module.css";

/** Title row with a back icon. Chrome stays on the first paint. */
export function BookingPageTitle({
  title,
  href,
  label,
}: {
  title: string;
  href: string;
  label: string;
}) {
  return (
    <div className={styles.pageHeading}>
      <Link href={href} className={styles.pageBack} aria-label={label}>
        <Icon name="chevron-left" />
      </Link>
      <h1 className={`${listing.title} ${styles.pageTitle}`}>{title}</h1>
    </div>
  );
}

/** Audits back target is the booking desk when the query id is a booking id. */
export function BookingAuditsTitle() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const href = isBookingId(id) ? bookingDetailHref(id) : "/bookings/";
  return <BookingPageTitle title="Audit Events" href={href} label="Back to booking" />;
}
