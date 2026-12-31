"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "@/config/catalog";
import type { BookingOffer } from "@/lib/bookings";
import { useAccountStatus } from "@/components/account/accountStatus";
import { cartOfferMismatch, productOffers, productSizes } from "@/cart/cart";
import { useCart } from "@/cart/CartProvider";
import styles from "./ProductCard.module.css";

function offerLabel(offer: BookingOffer, both: boolean): string {
  if (!both) return offer === "buy" ? "Buy Only" : "Rent Only";
  return offer === "buy" ? "Buy" : "Rent";
}

export function ProductCardQuickAdd({ product }: { product: Product }) {
  const cart = useCart();
  const account = useAccountStatus();
  const router = useRouter();
  const offers = productOffers(product);
  const sizes = productSizes(product);
  const [size, setSize] = useState("");
  const [pending, setPending] = useState<BookingOffer | "">("");
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const locked =
    offers.length > 0 && offers.every((offer) => cartOfferMismatch(cart.offer, offer))
      ? cartOfferMismatch(cart.offer, offers[0]!)
      : null;

  if (offers.length === 0) return null;

  async function add(offer: BookingOffer) {
    const blocked = cartOfferMismatch(cart.offer, offer);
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
    if (sizes.length > 0 && !size) {
      setError("Choose a size.");
      setAdded(false);
      return;
    }
    setPending(offer);
    const result = await cart.add({
      productId: product.id,
      quantity: 1,
      size: sizes.length > 0 ? size : "",
      offer,
    });
    setPending("");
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
    <div className={styles.quickAdd}>
      {sizes.length > 0 ? (
        <label className={styles.quickSize}>
          <span className={styles.sr}>Size</span>
          <select
            value={size}
            onChange={(event) => {
              setSize(event.target.value);
              setError("");
            }}
            aria-label="Size"
          >
            <option value="">Size</option>
            {sizes.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className={styles.quickActions}>
        {offers.map((offer) => {
          const blocked = cartOfferMismatch(cart.offer, offer);
          return (
            <button
              key={offer}
              type="button"
              className={`${styles.quickBtn} ${styles[offer]}`}
              disabled={Boolean(pending) || Boolean(blocked)}
              onClick={() => void add(offer)}
            >
              {pending === offer ? "Adding…" : offerLabel(offer, offers.length > 1)}
            </button>
          );
        })}
      </div>
      {locked ? (
        <p className={styles.quickNote} role="alert">
          {locked} <Link href="/cart/">View cart</Link>
        </p>
      ) : error ? (
        <p className={styles.quickNote} role="alert">
          {error}
        </p>
      ) : added ? (
        <p className={styles.quickNote} role="status">
          Added. <Link href="/cart/">View cart</Link>
        </p>
      ) : null}
    </div>
  );
}
