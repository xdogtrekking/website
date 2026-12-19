import Link from "next/link";
import { productCategoryIds, type Category, type GearCollection, type GearTag, type Product } from "@/config/catalog";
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

/** Stored category, tag, and collection membership. Unresolved ids are omitted. */
export function ProductMembership({
  product,
  categories,
  tags,
  collections,
}: {
  product: Product;
  categories: Category[];
  tags: GearTag[];
  collections: GearCollection[];
}) {
  const categoryLinks = uniqueById(
    productCategoryIds(product)
      .map((id) => categories.find((item) => item.id === id || item.slug === id))
      .filter((item): item is Category => Boolean(item)),
  );
  const tagNames = uniqueById(
    (product.tagIds ?? [])
      .map((id) => tags.find((item) => item.id === id || item.pageSlug === id))
      .filter((item): item is GearTag => Boolean(item)),
  );
  const collectionLinks = uniqueById(
    (product.collectionIds ?? [])
      .map((id) => collections.find((item) => item.id === id || item.pageSlug === id))
      .filter((item): item is GearCollection => Boolean(item)),
  );

  if (categoryLinks.length === 0 && tagNames.length === 0 && collectionLinks.length === 0) return null;

  return (
    <div className={styles.membership}>
      {categoryLinks.length > 0 ? (
        <p className={styles.row}>
          {categoryLinks.map((category, index) => (
            <span key={category.id}>
              {index > 0 ? ", " : null}
              <Link href={categoryHref(category.slug)} target="_blank" rel="noopener noreferrer">
                {category.name}
              </Link>
            </span>
          ))}
        </p>
      ) : null}
      {tagNames.length > 0 ? <p className={styles.row}>{tagNames.map((tag) => tag.name).join(", ")}</p> : null}
      {collectionLinks.length > 0 ? (
        <p className={styles.row}>
          {collectionLinks.map((collection, index) => (
            <span key={collection.id}>
              {index > 0 ? ", " : null}
              <Link href={collectionHref(collection.pageSlug)} target="_blank" rel="noopener noreferrer">
                {collection.name}
              </Link>
            </span>
          ))}
        </p>
      ) : null}
    </div>
  );
}
