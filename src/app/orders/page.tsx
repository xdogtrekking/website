import styles from "../listing.module.css";

export const metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Your orders</h1>
      <p className={styles.lead}>
        Sign in with phone OTP to see status, cancel inside the window, and download an invoice. Auth arrives with Firebase.
      </p>
    </div>
  );
}
