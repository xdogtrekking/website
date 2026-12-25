import { Suspense } from "react";
import { AccountTabs } from "@/components/account/AccountTabs";
import { CustomerBookingDetail } from "@/bookings/CustomerBookingDetail";
import { Shimmer } from "@/components/Shimmer";
import frame from "@/components/account/AccountTabs.module.css";
import desk from "@/bookings/CustomerBooking.module.css";
import styles from "../../listing.module.css";

export const metadata = { title: "Booking" };

/** Read-only customer booking desk. Query id keeps the static export independent of live booking ids. */
export default function BookingDetailPage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={`${frame.frame} ${desk.deskFrame}`}>
        <AccountTabs current="bookings" />
        <div className={`${frame.body} ${desk.deskBody}`}>
          <h1 className={styles.title}>Booking</h1>
          <Suspense
            fallback={
              <div aria-busy="true">
                <Shimmer width="40%" />
              </div>
            }
          >
            <CustomerBookingDetail />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
