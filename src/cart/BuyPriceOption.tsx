import type { BuyPrice } from "@/config/catalog";
import { buyPayableAmount } from "@/products/buyPrice";
import { rupees } from "./rentalPrice";
import styles from "./AddToCart.module.css";

/** Stored buy price, shown as a readout, not a control. */
export function BuyPriceOption({ buyPrice }: { buyPrice: BuyPrice }) {
  return (
    <dl className={styles.facts}>
      <div className={styles.fact}>
        <dt>Buy</dt>
        <dd>{rupees(buyPayableAmount(buyPrice))}</dd>
      </div>
    </dl>
  );
}
