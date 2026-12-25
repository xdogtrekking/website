import { Suspense } from "react";
import { AccountTabs } from "@/components/account/AccountTabs";
import { BookingAuditsTitle, BookingPageTitle } from "@/bookings/BookingPageTitle";
import { CustomerBookingAudits } from "@/bookings/CustomerBookingAudits";
import { Shimmer } from "@/components/Shimmer";
import frame from "@/components/account/AccountTabs.module.css";
import desk from "@/bookings/CustomerBooking.module.css";
import styles from "../../listing.module.css";

export const metadata = { title: "Booking audits" };

/** Read-only customer audit list. Query id keeps the static export independent of live booking ids. */
export default function BookingAuditsPage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={`${frame.frame} ${desk.deskFrame}`}>
        <AccountTabs current="bookings" />
        <div className={`${frame.body} ${desk.deskBody}`}>
          <Suspense
            fallback={<BookingPageTitle title="Audit Events" href="/bookings/" label="Back to bookings" />}
          >
            <BookingAuditsTitle />
          </Suspense>
          <Suspense
            fallback={
              <div aria-busy="true">
                <Shimmer width="40%" />
              </div>
            }
          >
            <CustomerBookingAudits />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
