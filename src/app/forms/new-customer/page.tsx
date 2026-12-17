import { NewCustomerWizard } from "@/components/new-customer/NewCustomerWizard";
import styles from "../../listing.module.css";

export const metadata = { title: "New customer" };

export default function NewCustomerPage() {
  return (
    <div className={`container ${styles.page} ${styles.walkIn}`}>
      <h1 className={styles.title}>New customer</h1>
      <p className={styles.lead}>
        Walk-in sign-up. This creates the customer record staff use for counter bookings.
      </p>
      <NewCustomerWizard />
    </div>
  );
}
