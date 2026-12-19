"use client";

import type { Product } from "@/config/catalog";
import { AddToCart } from "./AddToCart";
import styles from "./CollectionCartAdds.module.css";

/** Add from a collection page. Each add stores that collection id on the line. */
export function CollectionCartAdds({
  products,
  collectionId,
}: {
  products: Product[];
  collectionId: string;
}) {
  if (products.length === 0) return null;
  return (
    <ul className={styles.list}>
      {products.map((product) => (
        <li key={product.id} className={styles.item}>
          <h2 className={styles.name}>{product.name}</h2>
          <AddToCart product={product} collectionId={collectionId} />
        </li>
      ))}
    </ul>
  );
}
