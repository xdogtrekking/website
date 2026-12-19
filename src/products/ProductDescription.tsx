import { descriptionHasHtml, sanitizeDescriptionHtml } from "./productDescription";
import styles from "./ProductDescription.module.css";

/** Product-page description. HTML uses the allowed tags. Plain text keeps its line breaks. */
export function ProductDescription({ description }: { description: string }) {
  if (descriptionHasHtml(description)) {
    const html = sanitizeDescriptionHtml(description);
    if (!html) return null;
    return <div className={styles.description} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <p className={`${styles.description} ${styles.plain}`}>{description}</p>;
}
