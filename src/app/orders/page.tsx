import { AccountTabs, OrdersEmpty } from "@/components/account/AccountTabs";
import frame from "@/components/account/AccountTabs.module.css";
import styles from "../listing.module.css";

export const metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={frame.frame}>
        <AccountTabs current="orders" />
        <div className={frame.body}>
          <h1 className={styles.title}>Orders</h1>
          <OrdersEmpty />
        </div>
      </div>
    </div>
  );
}
