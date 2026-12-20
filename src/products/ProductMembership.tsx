import Link from "next/link";
import { productCategoryIds, type Category, type GearCollection, type Product } from "@/config/catalog";
import { collectionHref } from "@/collections/collections";
import { categoryHref } from "./paths";
import styles from "./ProductMembership.module.css";

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

/** Stored category and collection membership. Unresolved ids are omitted. Tags sit on the photo. */
export function ProductMembership({
  product,
  categories,
  collections,
}: {
  product: Product;
  categories: Category[];
  collections: GearCollection[];
}) {
  const categoryLinks = uniqueById(
    productCategoryIds(product)
      .map((id) => categories.find((item) => item.id === id || item.slug === id))
      .filter((item): item is Category => Boolean(item)),
  );
  const collectionLinks = uniqueById(
    (product.collectionIds ?? [])
      .map((id) => collections.find((item) => item.id === id || item.pageSlug === id))
      .filter((item): item is GearCollection => Boolean(item)),
  );

  if (categoryLinks.length === 0 && collectionLinks.length === 0) return null;

  return (
    <div className={styles.membership}>
      {categoryLinks.length > 0 ? (
        <div className={styles.row}>
          <p className={styles.label}>{categoryLinks.length === 1 ? "Category" : "Categories"}</p>
          <p className={styles.values}>
            {categoryLinks.map((category) => (
              <Link
                key={category.id}
                href={categoryHref(category.slug)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {category.name}
              </Link>
            ))}
          </p>
        </div>
      ) : null}
      {collectionLinks.length > 0 ? (
        <div className={styles.row}>
          <p className={styles.label}>{collectionLinks.length === 1 ? "Collection" : "Collections"}</p>
          <p className={styles.values}>
            {collectionLinks.map((collection) => (
              <Link
                key={collection.id}
                href={collectionHref(collection.pageSlug)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {collection.name}
              </Link>
            ))}
          </p>
        </div>
      ) : null}
    </div>
  );
}
