import Link from "next/link";
import styles from "../listing.module.css";

export const metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Your orders</h1>
      <p className={styles.lead}>
        Sign in with your mobile before you pay to see status, cancel inside the window, and download an invoice.{" "}
        <Link href="/new-customer/">Save your details</Link> if this is your first rental.
      </p>
    </div>
  );
}
