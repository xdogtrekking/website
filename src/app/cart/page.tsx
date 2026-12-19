import { AccountTabs } from "@/components/account/AccountTabs";
import frame from "@/components/account/AccountTabs.module.css";
import { CartCheckout } from "@/cart/CartCheckout";
import { CartLines } from "@/cart/CartLines";
import styles from "../listing.module.css";

export const metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={frame.frame}>
        <AccountTabs current="cart" />
        <div className={frame.body}>
          <h1 className={styles.title}>Cart</h1>
          <CartLines />
          <CartCheckout />
        </div>
      </div>
    </div>
  );
}
