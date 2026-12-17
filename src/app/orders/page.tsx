import { AccountTabs, OrdersEmpty } from "@/components/account/AccountTabs";
import styles from "../listing.module.css";

export const metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <div className={`container ${styles.page} ${styles.walkIn}`}>
      <h1 className={styles.title}>Orders</h1>
      <AccountTabs current="orders" />
      <OrdersEmpty />
    </div>
  );
}
