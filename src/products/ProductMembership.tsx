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

function TagChip({ tag }: { tag: GearTag }) {
  const tinted = Boolean(tag.backgroundColor || tag.textColor);
  return (
    <span
      className={styles.chip}
      style={
        tinted
          ? {
              background: tag.backgroundColor || undefined,
              color: tag.textColor || undefined,
            }
          : undefined
      }
    >
      {tag.name}
    </span>
  );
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
      {tagNames.length > 0 ? (
        <div className={styles.row}>
          <p className={styles.label}>{tagNames.length === 1 ? "Tag" : "Tags"}</p>
          <p className={styles.values}>
            {tagNames.map((tag) => (
              <TagChip key={tag.id} tag={tag} />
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
