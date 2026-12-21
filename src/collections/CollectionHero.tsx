import styles from "./CollectionHero.module.css";

/** First collection asset only. Scales to content width and keeps the file’s aspect. */
export function CollectionHero({ name, url }: { name: string; url: string }) {
  return (
    <div className={styles.hero}>
      <img src={url} alt={name} fetchPriority="high" decoding="async" />
    </div>
  );
}
