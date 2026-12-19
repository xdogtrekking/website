"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAccountStatus } from "@/components/account/accountStatus";
import { Shimmer } from "@/components/Shimmer";
import frame from "@/components/account/AccountTabs.module.css";
import { useCart } from "./CartProvider";
import { rupees, type CartQuote } from "./rentalPrice";
import styles from "./CartLines.module.css";

const PROFILE_CHECKOUT_ERROR = "Complete your profile before checkout.";

export function CartCheckout({ quote }: { quote: CartQuote }) {
  const router = useRouter();
  const account = useAccountStatus();
  const cart = useCart();
  const [error, setError] = useState("");

  const blocked = Boolean(account.ready && account.signedIn && (!account.completion || !account.completion.complete));

  if (!account.ready || !cart.ready) {
    return (
      <div className={frame.status} aria-busy="true">
        <Shimmer className={frame.sentence} />
      </div>
    );
  }

  if (!account.signedIn || cart.lines.length === 0) return null;

  function onCheckout() {
    if (!account.completion?.complete) {
      setError(PROFILE_CHECKOUT_ERROR);
      router.replace("/profile/");
      return;
    }
    setError("Checkout stays closed until payment succeeds. The cart is not cleared.");
  }

  return (
    <section className={styles.checkout} aria-labelledby="cart-checkout">
      <h2 id="cart-checkout" className={styles.checkoutTitle}>
        Checkout
      </h2>
      <p className={styles.total}>
        Total {quote.total != null ? rupees(quote.total) : "—"}
      </p>
      {quote.total == null ? <p className={styles.meta}>The total shows when every line has a rental price.</p> : null}
      {blocked ? (
        <>
          <p className={styles.error} role="alert">
            {PROFILE_CHECKOUT_ERROR}
          </p>
          <button type="button" className={styles.primary} onClick={onCheckout}>
            Checkout
          </button>
        </>
      ) : (
        <button type="button" className={styles.primary} onClick={onCheckout}>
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
