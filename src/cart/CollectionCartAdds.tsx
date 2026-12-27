"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "@/config/catalog";
import { useAccountStatus } from "@/components/account/accountStatus";
import { cartOfferMismatch, productSizes } from "./cart";
import { useCart } from "./CartProvider";
import { displayRentalDate, useRentalDates } from "./RentalDatesProvider";
import { collectionRentalAmount, rupees } from "./rentalPrice";
import addStyles from "./AddToCart.module.css";
import styles from "./CollectionCartAdds.module.css";

function dayLabel(days: number): string {
  return days === 1 ? "1 day" : `${days} days`;
}

/** One rental table and one add. Every member goes into the cart at quantity 1. */
export function CollectionCartAdds({
  products,
  collectionId,
}: {
  products: Product[];
  collectionId: string;
}) {
  const cart = useCart();
  const account = useAccountStatus();
  const dates = useRentalDates();
  const router = useRouter();
  const billedDays = dates.days ?? 1;
  const datedAmount = collectionRentalAmount(products, billedDays);
  const sizedProducts = products.filter((product) => productSizes(product).length > 0);
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const [pending, setPending] = useState(false);
  const dateRange =
    dates.start && dates.end ? `${displayRentalDate(dates.start)} – ${displayRentalDate(dates.end)}` : "";
  const blocked =
    products
      .map((product) => cartOfferMismatch(cart.offer, product.rent ? "rent" : "buy"))
      .find((message) => message != null) ?? null;

  if (products.length === 0) return null;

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
    for (const product of sizedProducts) {
      if (!sizes[product.id]) {
        setError("Choose a size.");
        setAdded(false);
        return;
      }
    }
    setPending(true);
    for (const product of products) {
      const needsSize = productSizes(product).length > 0;
      const result = await cart.add({
        productId: product.id,
        quantity: 1,
        size: needsSize ? (sizes[product.id] ?? "") : "",
        collectionId,
        offer: product.rent ? "rent" : "buy",
      });
      if (result.error) {
        setPending(false);
        setError(result.error);
        setAdded(false);
        if (result.error === "Log in to add this to the cart.") router.push("/login/");
        return;
      }
    }
    setPending(false);
    setError("");
    setAdded(true);
  }

  return (
    <form className={addStyles.form} onSubmit={(event) => void onSubmit(event)}>
      <dl className={addStyles.facts}>
        <div className={addStyles.fact}>
          <dt>Rental days</dt>
          <dd>{dateRange || "select the dates above"}</dd>
        </div>
        <div className={addStyles.fact}>
          <dt>Number of days</dt>
          <dd>{dayLabel(billedDays)}</dd>
        </div>
        {datedAmount != null ? (
          <>
            <div className={addStyles.fact}>
              <dt>Per day</dt>
              <dd>{rupees(datedAmount / billedDays)}</dd>
            </div>
            <div className={addStyles.fact}>
              <dt>Total</dt>
              <dd>{rupees(datedAmount)}</dd>
            </div>
          </>
        ) : null}
      </dl>
      <p className={addStyles.note}>security deposit applies for few items in this collection.</p>
      {datedAmount == null ? <p className={addStyles.note}>No rental price is set for these dates.</p> : null}
      {sizedProducts.length > 0 ? (
        <ul className={styles.list}>
          {sizedProducts.map((product) => (
            <li key={product.id} className={styles.item}>
              <label className={addStyles.field}>
                Size · {product.name}
                <select
                  value={sizes[product.id] ?? ""}
                  onChange={(event) =>
                    setSizes((current) => ({ ...current, [product.id]: event.target.value }))
                  }
                  required
                >
                  <option value="">Choose a size</option>
                  {productSizes(product).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </li>
          ))}
        </ul>
      ) : null}
      <button type="submit" className={addStyles.primary} disabled={pending || Boolean(blocked)}>
        Add to cart
      </button>
      {blocked ? (
        <p className={addStyles.error} role="alert">
          {blocked} <Link href="/cart/">View cart</Link>
        </p>
      ) : error ? (
        <p className={addStyles.error} role="alert">
          {error}
        </p>
      ) : null}
      {added ? (
        <p className={addStyles.note} role="status">
          Added. <Link href="/cart/">View cart</Link>
        </p>
      ) : null}
    </form>
  );
}
