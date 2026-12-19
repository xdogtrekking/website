"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "@/config/catalog";
import { useAccountStatus } from "@/components/account/accountStatus";
import { useCart } from "./CartProvider";
import styles from "./AddToCart.module.css";

export function AddToCart({ product }: { product: Product }) {
  const cart = useCart();
  const account = useAccountStatus();
  const router = useRouter();
  const rent = product.mode === "rent";
  const sizes = product.sizes?.filter((value) => value.trim().length > 0) ?? [];
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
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
    const result = cart.add({
      productId: product.id,
      quantity,
      size: rent && sizes.length > 0 ? size : "",
      start: "",
      end: "",
    });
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
    <form className={styles.form} onSubmit={onSubmit}>
      <p className={styles.mode}>{rent ? "Rent" : "Buy"}</p>
      {rent && sizes.length > 0 ? (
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
      <button type="submit" className={rent ? styles.primary : styles.outline}>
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
