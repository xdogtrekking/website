"use client";

import Link from "next/link";
import { productById } from "@/config/catalog";
import { Shimmer } from "@/components/Shimmer";
import { useAccountStatus } from "@/components/account/accountStatus";
import { useCatalog } from "@/products/CatalogProvider";
import frame from "@/components/account/AccountTabs.module.css";
import { useCart } from "./CartProvider";
import styles from "./CartLines.module.css";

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
        const product = line.productId ? productById(line.productId, catalog.products) : undefined;
        const name = product?.name ?? line.comboId ?? line.productId ?? "Cart line";
        const href = product ? `/products/${product.slug}/` : undefined;
        return (
          <li key={line.id} className={styles.line}>
            <div>
              <h2 className={styles.name}>
                {href ? <Link href={href}>{name}</Link> : name}
              </h2>
              {product ? <p className={styles.meta}>{product.priceBand}</p> : null}
              {line.size ? <p className={styles.meta}>Size {line.size}</p> : null}
              {line.collectionId ? <p className={styles.meta}>Collection {line.collectionId}</p> : null}
              {line.comboId ? <p className={styles.meta}>Combo</p> : null}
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
                      cart.setQuantity(line.id, next);
                    }
                  }}
                />
              </label>
              <button type="button" className={styles.remove} onClick={() => cart.remove(line.id)}>
                Remove
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
