import { descriptionHasHtml, sanitizeDescriptionHtml, withoutRentalPriceList } from "./productDescription";
import styles from "./ProductDescription.module.css";

/** Product-page description. HTML uses the allowed tags. Plain text keeps its line breaks. */
export function ProductDescription({ description }: { description: string }) {
  const visible = withoutRentalPriceList(description);
  if (!visible) return null;
  if (descriptionHasHtml(visible)) {
    const html = sanitizeDescriptionHtml(visible);
    if (!html) return null;
    return <div className={styles.description} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <p className={`${styles.description} ${styles.plain}`}>{visible}</p>;
}
