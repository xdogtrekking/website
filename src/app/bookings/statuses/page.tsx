import { BookingStatusFlow } from "@/bookings/BookingStatusFlow";
import styles from "../../listing.module.css";

export const metadata = { title: "Booking statuses" };

/** Display-only customer reference. Same path as the admin status page. */
export default function BookingStatusesPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Booking statuses</h1>
      <p className={styles.lead}>Tap a status to see what it means and where it can go next.</p>
      <BookingStatusFlow />
    </div>
  );
}
