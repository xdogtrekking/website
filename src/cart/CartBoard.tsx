"use client";

import { useMemo } from "react";
import { useAccountStatus } from "@/components/account/accountStatus";
import { useCatalog } from "@/products/CatalogProvider";
import { useCart } from "./CartProvider";
import { CartCheckout } from "./CartCheckout";
import { CartLines } from "./CartLines";
import { useRentalDates } from "./RentalDatesProvider";
import { quoteCart } from "./rentalPrice";
import styles from "./CartLines.module.css";

/** Cart listing and locked checkout. Dates come from the shared nav control; the cart line does not store them. */
export function CartBoard() {
  const cart = useCart();
  const catalog = useCatalog();
  const account = useAccountStatus();
  const dates = useRentalDates();

  const ready = account.ready && cart.ready && account.signedIn;
  const quote = useMemo(
    () => quoteCart(cart.lines, dates.start, dates.end, catalog),
    [cart.lines, dates.start, dates.end, catalog],
  );

  return (
    <>
      <CartLines quote={quote} />
      {ready && quote.days ? <p className={styles.meta}>{quote.days} rental days</p> : null}
      <CartCheckout quote={quote} />
    </>
  );
}
