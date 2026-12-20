"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { productById } from "@/config/catalog";
import { useAccountStatus } from "@/components/account/accountStatus";
import { Shimmer } from "@/components/Shimmer";
import { useCatalog } from "@/products/CatalogProvider";
import frame from "@/components/account/AccountTabs.module.css";
import { useCart } from "./CartProvider";
import { useRentalDates } from "./RentalDatesProvider";
import { rupees, type CartQuote } from "./rentalPrice";
import styles from "./CartLines.module.css";

const PROFILE_CHECKOUT_ERROR = "Complete your profile before checkout.";

export function CartCheckout({ quote }: { quote: CartQuote }) {
  const router = useRouter();
  const account = useAccountStatus();
  const cart = useCart();
  const catalog = useCatalog();
  const dates = useRentalDates();
  const [error, setError] = useState("");

  const blocked = Boolean(account.ready && account.signedIn && (!account.completion || !account.completion.complete));
  const datesReady = Boolean(dates.start && dates.end);

  if (!account.ready || !cart.ready) {
    return (
      <div className={frame.status} aria-busy="true">
        <Shimmer className={frame.sentence} />
      </div>
    );
  }

  if (!account.signedIn || cart.lines.length === 0) return null;

  function onCheckout() {
    if (!datesReady) return;
    if (!account.completion?.complete) {
      setError(PROFILE_CHECKOUT_ERROR);
      router.replace("/profile/");
      return;
    }
    setError("Checkout stays closed until payment succeeds. The cart is not cleared.");
  }

  const days = quote.days;

  return (
    <section className={styles.checkout} aria-labelledby="cart-checkout">
      <h2 id="cart-checkout" className={styles.checkoutTitle}>
        Checkout
      </h2>
      <div className={styles.breakdown}>
        <p className={styles.breakdownDays}>{days ? `${days} days` : "Choose an end date after the start date."}</p>
        <ul className={styles.breakdownList}>
          {cart.lines.map((line) => {
            const product = line.productId ? productById(line.productId, catalog.products) : undefined;
            const combo = line.comboId ? catalog.combos.find((item) => item.id === line.comboId) : undefined;
            const name = product?.name ?? combo?.name ?? line.productId ?? line.comboId ?? "Cart line";
            const priced = quote.lines.find((item) => item.lineId === line.id);
            const perDay =
              priced?.amount != null && days && line.quantity > 0 ? priced.amount / days / line.quantity : null;
            return (
              <li key={line.id} className={styles.breakdownLine}>
                <p className={styles.breakdownName}>{name}</p>
                {perDay != null && priced?.amount != null && days ? (
                  <>
                    <p className={styles.meta}>{rupees(perDay)} per day</p>
                    <p className={styles.meta}>
                      {rupees(perDay)} × {days} days × {line.quantity} = {rupees(priced.amount)}
                    </p>
                  </>
                ) : (
                  <p className={styles.meta}>{priced?.note || "Line total shows when the dates have a price."}</p>
                )}
              </li>
            );
          })}
        </ul>
        {quote.securityDeposit != null ? (
          <p className={styles.breakdownRow}>
            <span>Security deposit</span>
            <span>{rupees(quote.securityDeposit)}</span>
          </p>
        ) : null}
        <p className={styles.breakdownRow}>
          <span>Tax</span>
          <span>{rupees(0)}</span>
        </p>
        <p className={styles.total}>
          <span>Total</span>
          <span>{quote.total != null ? rupees(quote.total) : "—"}</span>
        </p>
      </div>
      {quote.total == null ? <p className={styles.meta}>The total shows when every line has a rental price.</p> : null}
      {blocked ? (
        <>
          <p className={styles.error} role="alert">
            {PROFILE_CHECKOUT_ERROR}
          </p>
          <button type="button" className={styles.primary} disabled={!datesReady} onClick={onCheckout}>
            Checkout
          </button>
        </>
      ) : (
        <button type="button" className={styles.primary} disabled={!datesReady} onClick={onCheckout}>
          Checkout
        </button>
      )}
      {error && account.completion?.complete ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
