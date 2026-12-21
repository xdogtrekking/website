import type { GearTag, Product } from "@/config/catalog";
import styles from "./ProductTagMarks.module.css";

function markForProduct(product: Product, tags: GearTag[]): GearTag | undefined {
  const id = product.tagId;
  if (!id) return undefined;
  return tags.find((item) => item.id === id || item.pageSlug === id);
}

/** Stored tag on the product photo. Fill and label come from the tag record. */
export function ProductTagMarks({ product, tags }: { product: Product; tags: GearTag[] }) {
  const tag = markForProduct(product, tags);
  if (!tag) return null;
  return (
    <ul className={styles.marks}>
      <li
        className={styles.chip}
        style={
          tag.backgroundColor || tag.textColor
            ? { background: tag.backgroundColor || undefined, color: tag.textColor || undefined }
            : undefined
        }
      >
        {tag.name}
      </li>
    </ul>
  );
}
