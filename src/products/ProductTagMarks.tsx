import type { GearTag, Product } from "@/config/catalog";
import styles from "./ProductTagMarks.module.css";

function uniqueTags(product: Product, tags: GearTag[]): GearTag[] {
  const seen = new Set<string>();
  const rows: GearTag[] = [];
  for (const id of product.tagIds ?? []) {
    const tag = tags.find((item) => item.id === id || item.pageSlug === id);
    if (!tag || seen.has(tag.id)) continue;
    seen.add(tag.id);
    rows.push(tag);
  }
  return rows;
}

/** Stored tags on the product photo. Fill and label come from the tag record. */
export function ProductTagMarks({ product, tags }: { product: Product; tags: GearTag[] }) {
  const marks = uniqueTags(product, tags);
  if (marks.length === 0) return null;
  return (
    <ul className={styles.marks}>
      {marks.map((tag) => (
        <li
          key={tag.id}
          className={styles.chip}
          style={
            tag.backgroundColor || tag.textColor
              ? { background: tag.backgroundColor || undefined, color: tag.textColor || undefined }
              : undefined
          }
        >
          {tag.name}
        </li>
      ))}
    </ul>
  );
}
