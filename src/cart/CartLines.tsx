"use client";

import Link from "next/link";
import { productById } from "@/config/catalog";
import { Shimmer } from "@/components/Shimmer";
import { useAccountStatus } from "@/components/account/accountStatus";
import { useCatalog } from "@/products/CatalogProvider";
import frame from "@/components/account/AccountTabs.module.css";
import { useCart } from "./CartProvider";
import styles from "./CartLines.module.css";

function displayDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(year, month - 1, day),
  );
}

export function CartLines() {
  const cart = useCart();
  const catalog = useCatalog();
  const account = useAccountStatus();

  if (!account.ready || !cart.ready || !account.signedIn) {
    return (
      <div className={frame.status} aria-busy="true">
        <Shimmer className={frame.sentence} />
      </div>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <>
        <p className={styles.lead}>Your cart is empty.</p>
        <Link href="/#categories" className={styles.primary}>
          Browse gear
        </Link>
      </>
    );
  }

  return (
    <ul className={styles.list}>
      {cart.lines.map((line) => {
        const product = productById(line.productId, catalog.products);
        if (!product) return null;
        const rent = product.mode === "rent";
        return (
          <li key={line.lineId} className={styles.line}>
            <div>
              <h2 className={styles.name}>
                <Link href={`/products/${product.slug}/`}>{product.name}</Link>
              </h2>
              <p className={styles.meta}>{product.priceBand}</p>
              {rent && line.size ? <p className={styles.meta}>Size {line.size}</p> : null}
              {rent && line.start && line.end ? (
                <p className={styles.meta}>
                  {displayDate(line.start)} to {displayDate(line.end)}
                </p>
              ) : null}
              {!rent ? <p className={styles.meta}>Buy. No dates.</p> : null}
            </div>
            <div className={styles.actions}>
              <label className={styles.qty}>
                Quantity
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={line.quantity}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    if (Number.isSafeInteger(next) && next >= 1) {
                      cart.setQuantity(line.lineId, next);
                    }
                  }}
                />
              </label>
              <button type="button" className={styles.remove} onClick={() => cart.remove(line.lineId)}>
                Remove
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
