"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "@/config/catalog";
import { useAccountStatus } from "@/components/account/accountStatus";
import { useCatalog } from "@/products/CatalogProvider";
import { productSizes } from "./cart";
import { useCart } from "./CartProvider";
import { BuyPriceOption } from "./BuyPriceOption";
import { displayRentalDate, useRentalDates } from "./RentalDatesProvider";
import { applyCollectionDiscount, offeredDayPrices, payableAmount, rentalAmountForDays, rupees } from "./rentalPrice";
import styles from "./AddToCart.module.css";

function dayLabel(days: number): string {
  return days === 1 ? "1 day" : `${days} days`;
}

export function AddToCart({ product, collectionId }: { product: Product; collectionId?: string }) {
  const cart = useCart();
  const account = useAccountStatus();
  const dates = useRentalDates();
  const catalog = useCatalog();
  const router = useRouter();
  const rent = product.mode === "rent";
  const sizes = productSizes(product);
  const dayRows = rent ? offeredDayPrices(product.dayPrices) : [];
  const datedBase = rent && dates.days != null ? rentalAmountForDays(dayRows, dates.days) : null;
  const collection = collectionId ? catalog.collections.find((item) => item.id === collectionId) : undefined;
  const datedAmount = datedBase == null ? null : applyCollectionDiscount(datedBase, collection?.discount);
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const [pending, setPending] = useState(false);
  const dateRange =
    dates.start && dates.end ? `${displayRentalDate(dates.start)} – ${displayRentalDate(dates.end)}` : "";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    if (rent && dates.days == null) {
      setError("Select dates to see pricing.");
      setAdded(false);
      return;
    }
    setPending(true);
    const result = await cart.add({
      productId: product.id,
      quantity,
      size: sizes.length > 0 ? size : "",
      ...(collectionId ? { collectionId } : {}),
    });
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
      <p className={styles.mode}>{rent ? "Rent" : "Buy"}</p>
      {dayRows.length > 0 ? (
        <dl className={styles.facts}>
          {dayRows.map((row) => (
            <div key={row.days} className={styles.fact}>
              <dt>{dayLabel(row.days)}</dt>
              <dd>{rupees(payableAmount(row))}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {rent ? (
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt>Rental dates</dt>
            <dd>{dateRange || "Select dates above"}</dd>
          </div>
          {dates.days != null && datedAmount != null ? (
            <>
              <div className={styles.fact}>
                <dt>Total</dt>
                <dd>{rupees(datedAmount)}</dd>
              </div>
              <div className={styles.fact}>
                <dt>Per day</dt>
                <dd>{rupees(datedAmount / dates.days)}</dd>
              </div>
            </>
          ) : null}
          {typeof product.securityDeposit === "number" ? (
            <div className={styles.fact}>
              <dt>Security deposit</dt>
              <dd>{rupees(product.securityDeposit)}</dd>
            </div>
          ) : null}
        </dl>
      ) : typeof product.securityDeposit === "number" ? (
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt>Security deposit</dt>
            <dd>{rupees(product.securityDeposit)}</dd>
          </div>
        </dl>
      ) : null}
      {rent && dates.days == null ? <p className={styles.note}>Select dates to see pricing.</p> : null}
      {rent && dates.days != null && datedAmount == null ? (
        <p className={styles.note}>No rental price is set for these dates.</p>
      ) : null}
      {product.buyPrice ? <BuyPriceOption buyPrice={product.buyPrice} /> : null}
      {sizes.length > 0 ? (
        <label className={styles.field}>
          Size
          <select value={size} onChange={(event) => setSize(event.target.value)} required>
            <option value="">Choose a size</option>
            {sizes.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      ) : null}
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
      <button type="submit" className={rent ? styles.primary : styles.outline} disabled={pending}>
        Add to cart
      </button>
      {error ? (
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
