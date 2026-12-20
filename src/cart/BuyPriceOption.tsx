import type { BuyPrice } from "@/config/catalog";
import { buyPayableAmount } from "@/products/buyPrice";
import { rupees } from "./rentalPrice";
import styles from "./DayPriceOptions.module.css";

/** Stored buy price, shown with the same row as a rental length option. */
export function BuyPriceOption({ buyPrice }: { buyPrice: BuyPrice }) {
  return (
    <div className={styles.group}>
      <p className={styles.legend}>Buy</p>
      <div className={styles.option}>
        <span>Buy</span>
        <span>{rupees(buyPayableAmount(buyPrice))}</span>
      </div>
    </div>
  );
}
