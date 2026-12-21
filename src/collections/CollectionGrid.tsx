import Link from "next/link";
import type { GearCollection, Product } from "@/config/catalog";
import { collectionHref, collectionOptionImage } from "./collections";
import styles from "@/products/ProductCard.module.css";

/** Listing-sized collection cards. Share image and name only — no price. */
export function CollectionGrid({
  collections,
  products,
}: {
  collections: GearCollection[];
  products: Product[];
}) {
  if (collections.length === 0) return null;
  return (
    <div className={styles.grid}>
      {collections.map((collection, index) => {
        const image = collectionOptionImage(collection, products);
        return (
          <Link
            key={collection.id}
            href={collectionHref(collection.pageSlug)}
            scroll={false}
            className={`${styles.card} ${styles.flat}`}
          >
            <div className={styles.photo}>
              {image ? (
                <img
                  src={image}
                  alt={collection.name}
                  width={400}
                  height={400}
                  loading={index < 2 ? "eager" : "lazy"}
                  fetchPriority={index < 2 ? "high" : "auto"}
                  decoding="async"
                />
              ) : null}
            </div>
            <div className={styles.body}>
              <span className={styles.title}>{collection.name}</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
