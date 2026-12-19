import { AccountTabs } from "@/components/account/AccountTabs";
import frame from "@/components/account/AccountTabs.module.css";
import { CartBoard } from "@/cart/CartBoard";
import styles from "../listing.module.css";

export const metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={frame.frame}>
        <AccountTabs current="cart" />
        <div className={frame.body}>
          <h1 className={styles.title}>Cart</h1>
          <CartBoard />
        </div>
      </div>
    </div>
  );
}
