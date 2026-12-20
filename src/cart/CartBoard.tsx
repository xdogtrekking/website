"use client";

import { useMemo } from "react";
import { useAccountStatus } from "@/components/account/accountStatus";
import { useCatalog } from "@/products/CatalogProvider";
import { useCart } from "./CartProvider";
import { CartCheckout } from "./CartCheckout";
import { CartLines } from "./CartLines";
import { DateRange } from "./DateRange";
import { useRentalDates } from "./RentalDatesProvider";
import { defaultRentalRange, quoteCart } from "./rentalPrice";
import styles from "./CartLines.module.css";

/** Cart listing, rental dates, and locked checkout. Dates stay on the page; the cart line does not store them. */
export function CartBoard() {
  const cart = useCart();
  const catalog = useCatalog();
  const account = useAccountStatus();
  const dates = useRentalDates();

  const ready = account.ready && cart.ready && account.signedIn;
  const fallback = useMemo(
    () => (ready ? defaultRentalRange(cart.lines, catalog) : { start: "", end: "" }),
    [ready, cart.lines, catalog],
  );
  const shared = Boolean(dates.start && dates.end);
  const start = shared ? dates.start : fallback.start;
  const end = shared ? dates.end : fallback.end;
  const quote = useMemo(() => quoteCart(cart.lines, start, end, catalog), [cart.lines, start, end, catalog]);

  return (
    <>
      <CartLines quote={quote} />
      {ready ? (
        <div className={styles.dates}>
          <DateRange start={start} end={end} onChange={dates.chooseDates} />
          {quote.days ? <p className={styles.meta}>{quote.days} rental days</p> : null}
        </div>
      ) : null}
      <CartCheckout quote={quote} />
    </>
  );
}
