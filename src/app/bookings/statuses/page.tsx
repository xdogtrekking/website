import { Suspense } from "react";
import { BookingStatusFlowFromQuery } from "@/bookings/BookingStatusFlow";
import { Shimmer } from "@/components/Shimmer";
import styles from "../../listing.module.css";

export const metadata = { title: "Booking statuses" };

/** Display-only customer reference. Same path and query params as the admin status page. */
export default function BookingStatusesPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Booking statuses</h1>
      <Suspense fallback={<Shimmer width="16rem" />}>
        <BookingStatusFlowFromQuery />
      </Suspense>
    </div>
  );
}
