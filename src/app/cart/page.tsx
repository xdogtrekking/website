import { AccountTabs } from "@/components/account/AccountTabs";
import frame from "@/components/account/AccountTabs.module.css";
import { CartLines } from "@/components/CartLines";
import styles from "../listing.module.css";

export const metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={frame.frame}>
        <AccountTabs current="cart" requireSignIn={false} />
        <div className={frame.body}>
          <h1 className={styles.title}>Cart</h1>
          <CartLines />
        </div>
      </div>
    </div>
  );
}
