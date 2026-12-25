import { Suspense } from "react";
import { AccountTabs } from "@/components/account/AccountTabs";
import { BookingPageTitle } from "@/bookings/BookingPageTitle";
import { CustomerBookingDetail } from "@/bookings/CustomerBookingDetail";
import { CustomerBookingHold } from "@/bookings/CustomerBookingHold";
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
          <BookingPageTitle title="Booking" href="/bookings/" label="Back to bookings" />
          <Suspense fallback={<CustomerBookingHold id="" />}>
            <CustomerBookingDetail />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
