import { Suspense } from "react";
import { BookingAuditsRedirect } from "@/bookings/BookingAuditsRedirect";
import styles from "../../listing.module.css";

export const metadata = { title: "Booking" };

/** Static export cannot emit an HTTP redirect, so the old audits path sends the browser to the booking desk. */
export default function BookingAuditsPage() {
  return (
    <div className={`container ${styles.page}`}>
      <Suspense
        fallback={
          <p>
            <a href="/bookings/">Continue</a>
          </p>
        }
      >
        <BookingAuditsRedirect />
      </Suspense>
    </div>
  );
}
