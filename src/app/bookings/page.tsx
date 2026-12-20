import { AccountTabs, BookingsEmpty } from "@/components/account/AccountTabs";
import frame from "@/components/account/AccountTabs.module.css";
import styles from "../listing.module.css";

export const metadata = { title: "Bookings" };

export default function BookingsPage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={frame.frame}>
        <AccountTabs current="bookings" />
        <div className={frame.body}>
          <h1 className={styles.title}>Bookings</h1>
          <BookingsEmpty />
        </div>
      </div>
    </div>
  );
}
