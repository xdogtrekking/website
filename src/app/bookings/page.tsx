import { AccountTabs } from "@/components/account/AccountTabs";
import { BookingsList } from "@/components/account/BookingsList";
import frame from "@/components/account/AccountTabs.module.css";
import styles from "../listing.module.css";

export const metadata = { title: "Bookings" };

export default function BookingsPage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={`${frame.frame} ${frame.frameWide}`}>
        <AccountTabs current="bookings" />
        <div className={`${frame.body} ${frame.bodyWide}`}>
          <h1 className={styles.title}>Bookings</h1>
          <BookingsList />
        </div>
      </div>
    </div>
  );
}
