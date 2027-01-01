import { Suspense } from "react";
import { AccountPage } from "@/components/account/AccountTabs";
import { BookingPageTitle } from "@/bookings/BookingPageTitle";
import { CustomerBookingDetail } from "@/bookings/CustomerBookingDetail";
import { CustomerBookingHold } from "@/bookings/CustomerBookingHold";

export const metadata = { title: "Booking" };

/** Read-only customer booking desk. Query id keeps the static export independent of live booking ids. */
export default function BookingDetailPage() {
  return (
    <AccountPage
      current="bookings"
      heading={<BookingPageTitle title="Booking" href="/bookings/" label="Back to bookings" />}
    >
      <Suspense fallback={<CustomerBookingHold id="" />}>
        <CustomerBookingDetail />
      </Suspense>
    </AccountPage>
  );
}
