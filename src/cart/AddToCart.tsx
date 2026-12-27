"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "@/config/catalog";
import type { BookingOffer } from "@/lib/bookings";
import { useAccountStatus } from "@/components/account/accountStatus";
import { buyPayableAmount } from "@/products/buyPrice";
import { cartOfferMismatch, productOffers, productSizes } from "./cart";
import { useCart } from "./CartProvider";
import { BuyPriceOption } from "./BuyPriceOption";
import { displayRentalDate, useRentalDates } from "./RentalDatesProvider";
import { offeredDayPrices, rentalAmountForDays, rupees } from "./rentalPrice";
import styles from "./AddToCart.module.css";

function dayLabel(days: number): string {
  return days === 1 ? "1 day" : `${days} days`;
}

function soleOffer(product: Product): BookingOffer | "" {
  const offers = productOffers(product);
  return offers.length === 1 ? offers[0] : "";
}

function RentFacts({
  product,
  dateRange,
  billedDays,
  datedAmount,
}: {
  product: Product;
  dateRange: string;
  billedDays: number;
  datedAmount: number | null;
}) {
  return (
    <>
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
      {typeof product.securityDeposit === "number" ? (
        <p className={styles.note}>Security deposit applies for this product</p>
      ) : null}
      {datedAmount == null ? <p className={styles.note}>No rental price is set for these dates.</p> : null}
    </>
  );
}

export function AddToCart({ product, collectionId }: { product: Product; collectionId?: string }) {
  const cart = useCart();
  const account = useAccountStatus();
  const dates = useRentalDates();
  const router = useRouter();
  const offers = productOffers(product);
  const both = offers.length > 1;
  const sizes = productSizes(product);
  const [choice, setChoice] = useState<BookingOffer | "">(soleOffer(product));
  const offer = both ? choice : soleOffer(product);
  const rent = offer === "rent";
  const buy = offer === "buy";
  const dayRows = product.rent ? offeredDayPrices(product.dayPrices) : [];
  const billedDays = dates.days ?? 1;
  const datedAmount = product.rent ? rentalAmountForDays(dayRows, billedDays) : null;
  const buyAmount = product.buyPrice ? buyPayableAmount(product.buyPrice) : null;
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const [pending, setPending] = useState(false);
  const dateRange =
    dates.start && dates.end ? `${displayRentalDate(dates.start)} – ${displayRentalDate(dates.end)}` : "";
  const blocked = offer === "buy" || offer === "rent" ? cartOfferMismatch(cart.offer, offer) : null;
  const showBuyPrice = buy || (both && !choice);
  const showRentPrice = rent || (both && !choice);

  useEffect(() => {
    if (!both || choice) return;
    if (cart.offer === "buy" || cart.offer === "rent") setChoice(cart.offer);
  }, [both, cart.offer, choice]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (offer !== "buy" && offer !== "rent") {
      setError("Choose Buy or Rent.");
      setAdded(false);
      return;
    }
    if (blocked) {
      setError(blocked);
      setAdded(false);
      return;
    }
    if (rent && dates.days == null) {
      setError("Select dates to see pricing.");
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
    setPending(true);
    const result = await cart.add({
      productId: product.id,
      quantity,
      size: sizes.length > 0 ? size : "",
      offer,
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
      {both ? (
        <>
          <p className={styles.note}>This product can be bought or rented.</p>
          <fieldset className={styles.offer}>
            <legend>Buy or Rent</legend>
            <label className={styles.offerChoice}>
              <input
                type="radio"
                name="offer"
                value="buy"
                checked={choice === "buy"}
                onChange={() => {
                  setChoice("buy");
                  setError("");
                }}
              />
              Buy{buyAmount != null ? ` · ${rupees(buyAmount)}` : ""}
            </label>
            <label className={styles.offerChoice}>
              <input
                type="radio"
                name="offer"
                value="rent"
                checked={choice === "rent"}
                onChange={() => {
                  setChoice("rent");
                  setError("");
                }}
              />
              Rent{datedAmount != null ? ` · ${rupees(datedAmount)}` : ""}
            </label>
          </fieldset>
        </>
      ) : (
        <p className={styles.mode}>{rent ? "Rent" : "Buy"}</p>
      )}
      {showRentPrice ? (
        <RentFacts product={product} dateRange={dateRange} billedDays={billedDays} datedAmount={datedAmount} />
      ) : null}
      {showBuyPrice && product.buyPrice ? <BuyPriceOption buyPrice={product.buyPrice} /> : null}
      {showBuyPrice && !product.buyPrice ? <p className={styles.note}>No buy price is set for this product.</p> : null}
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
      <button type="submit" className={rent ? styles.primary : styles.outline} disabled={pending || Boolean(blocked)}>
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
