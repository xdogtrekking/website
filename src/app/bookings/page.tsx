import { AccountPage } from "@/components/account/AccountTabs";
import { BookingsList } from "@/components/account/BookingsList";

export const metadata = { title: "Bookings" };

export default function BookingsPage() {
  return (
    <AccountPage current="bookings" title="Bookings" wide>
      <BookingsList />
    </AccountPage>
  );
}
