"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { Product } from "@/config/catalog";
import { MAX_QUANTITY } from "@/lib/cart";
import { DateRange } from "./DateRange";
import { useCart } from "./CartProvider";
import styles from "./AddToCart.module.css";

export function AddToCart({ product }: { product: Product }) {
  const cart = useCart();
  const rent = product.mode === "rent";
  const [size, setSize] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = cart.add({
      productId: product.id,
      quantity,
      size: rent ? size : "",
      start: rent ? start : "",
      end: rent ? end : "",
    });
    if (result.error) {
      setError(result.error);
      setAdded(false);
      return;
    }
    setError("");
    setAdded(true);
  }

  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <p className={styles.mode}>{rent ? "Rent" : "Buy"}</p>
      {rent ? (
        <>
          <label className={styles.field}>
            Size
            <select value={size} onChange={(event) => setSize(event.target.value)} required>
              <option value="">Choose a size</option>
              {(product.sizes ?? []).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <DateRange
            start={start}
            end={end}
            onChange={(next) => {
              setStart(next.start);
              setEnd(next.end);
            }}
          />
        </>
      ) : (
        <p className={styles.note}>No rental dates on a buy line.</p>
      )}
      <label className={styles.field}>
        Quantity
        <input
          type="number"
          min={1}
          max={MAX_QUANTITY}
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
