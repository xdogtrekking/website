"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Combo } from "@/config/catalog";
import { useAccountStatus } from "@/components/account/accountStatus";
import { cartOfferMismatch } from "./cart";
import { useCart } from "./CartProvider";
import { displayRentalDate, useRentalDates } from "./RentalDatesProvider";
import { offeredDayPrices, rentalAmountForDays, rupees } from "./rentalPrice";
import styles from "./AddToCart.module.css";

function dayLabel(days: number): string {
  return days === 1 ? "1 day" : `${days} days`;
}

/** Combo add. Prices from the combo’s own day map and deposit. Stores `comboId`, not member product ids. */
export function AddComboToCart({ combo }: { combo: Combo }) {
  const cart = useCart();
  const account = useAccountStatus();
  const dates = useRentalDates();
  const router = useRouter();
  const dayRows = offeredDayPrices(combo.dayPrices);
  const billedDays = dates.days ?? 1;
  const datedAmount = rentalAmountForDays(dayRows, billedDays);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const [pending, setPending] = useState(false);
  const dateRange =
    dates.start && dates.end ? `${displayRentalDate(dates.start)} – ${displayRentalDate(dates.end)}` : "";
  const blocked = cartOfferMismatch(cart.offer, "rent");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blocked) {
      setError(blocked);
      setAdded(false);
      return;
    }
    if (!account.ready) {
      setError("The cart is still loading.");
      setAdded(false);
      return;
    }
    if (!account.signedIn) {
      setError("Log in to add this to the cart.");
      setAdded(false);
      router.push("/login/");
      return;
    }
    if (dates.days == null) {
      setError("Select dates to see pricing.");
      setAdded(false);
      return;
    }
    setPending(true);
    const result = await cart.add({ comboId: combo.id, quantity });
    setPending(false);
    if (result.error) {
      setError(result.error);
      setAdded(false);
      if (result.error === "Log in to add this to the cart.") router.push("/login/");
      return;
    }
    setError("");
    setAdded(true);
  }

  return (
    <form className={styles.form} onSubmit={(event) => void onSubmit(event)}>
      <p className={styles.mode}>Rent</p>
      <dl className={styles.facts}>
        <div className={styles.fact}>
          <dt>Rental days</dt>
          <dd>{dateRange || "select the dates above"}</dd>
        </div>
        <div className={styles.fact}>
          <dt>Number of days</dt>
          <dd>{dayLabel(billedDays)}</dd>
        </div>
        {datedAmount != null ? (
          <>
            <div className={styles.fact}>
              <dt>Per day</dt>
              <dd>{rupees(datedAmount / billedDays)}</dd>
            </div>
            <div className={styles.fact}>
              <dt>Total</dt>
              <dd>{rupees(datedAmount)}</dd>
            </div>
          </>
        ) : null}
      </dl>
      {typeof combo.securityDeposit === "number" ? (
        <p className={styles.note}>Security deposit applies for this product</p>
      ) : null}
      {datedAmount == null ? <p className={styles.note}>No rental price is set for these dates.</p> : null}
      <label className={styles.field}>
        Quantity
        <input
          type="number"
          min={1}
          inputMode="numeric"
          value={quantity}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isInteger(next)) setQuantity(next);
          }}
          required
        />
      </label>
      <button type="submit" className={styles.primary} disabled={pending || Boolean(blocked)}>
        Add to cart
      </button>
      {blocked ? (
        <p className={styles.error} role="alert">
          {blocked} <Link href="/cart/">View cart</Link>
        </p>
      ) : error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      {added ? (
        <p className={styles.note} role="status">
          Added. <Link href="/cart/">View cart</Link>
        </p>
      ) : null}
    </form>
  );
}
