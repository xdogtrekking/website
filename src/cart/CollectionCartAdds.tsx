"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "@/config/catalog";
import { useAccountStatus } from "@/components/account/accountStatus";
import { productSizes, quantityOk } from "./cart";
import { useCart } from "./CartProvider";
import addStyles from "./AddToCart.module.css";
import styles from "./CollectionCartAdds.module.css";

type LineChoice = {
  size: string;
  quantity: number;
};

/** One action adds every product in the collection, each attributed to that collection. */
export function CollectionCartAdds({
  products,
  collectionId,
}: {
  products: Product[];
  collectionId: string;
}) {
  const cart = useCart();
  const account = useAccountStatus();
  const router = useRouter();
  const [choices, setChoices] = useState<Record<string, LineChoice>>(() =>
    Object.fromEntries(products.map((product) => [product.id, { size: "", quantity: 1 }])),
  );
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const [pending, setPending] = useState(false);

  if (products.length === 0) return null;

  function choiceFor(productId: string): LineChoice {
    return choices[productId] ?? { size: "", quantity: 1 };
  }

  function updateChoice(productId: string, patch: Partial<LineChoice>) {
    setChoices((current) => ({
      ...current,
      [productId]: { ...choiceFor(productId), ...patch },
    }));
  }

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
    for (const product of products) {
      const choice = choiceFor(product.id);
      if (!quantityOk(choice.quantity)) {
        setError("Quantity is a whole number of at least 1.");
        setAdded(false);
        return;
      }
      const sizes = productSizes(product);
      if (sizes.length > 0 && !choice.size) {
        setError("Choose a size.");
        setAdded(false);
        return;
      }
    }
    setPending(true);
    for (const product of products) {
      const choice = choiceFor(product.id);
      const sizes = productSizes(product);
      const result = await cart.add({
        productId: product.id,
        quantity: choice.quantity,
        size: sizes.length > 0 ? choice.size : "",
        collectionId,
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
      <ul className={styles.list}>
        {products.map((product) => {
          const sizes = productSizes(product);
          const choice = choiceFor(product.id);
          return (
            <li key={product.id} className={styles.item}>
              <h2 className={styles.name}>{product.name}</h2>
              {sizes.length > 0 ? (
                <label className={addStyles.field}>
                  Size
                  <select
                    value={choice.size}
                    onChange={(event) => updateChoice(product.id, { size: event.target.value })}
                    required
                  >
                    <option value="">Choose a size</option>
                    {sizes.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <label className={addStyles.field}>
                Quantity
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={choice.quantity}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    if (Number.isInteger(next)) updateChoice(product.id, { quantity: next });
                  }}
                  required
                />
              </label>
            </li>
          );
        })}
      </ul>
      <button type="submit" className={addStyles.primary} disabled={pending}>
        Add collection to cart
      </button>
      {error ? (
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
