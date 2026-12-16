import { NewCustomerForm } from "@/components/NewCustomerForm";
import styles from "../listing.module.css";

export const metadata = { title: "New customer" };

export default function NewCustomerPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>New customer</h1>
      <p className={styles.lead}>
        Add your mobile, name, and email before you pay, so the order has an owner. Browsing and the cart stay open without an account.
      </p>
      <NewCustomerForm />
    </div>
  );
}
