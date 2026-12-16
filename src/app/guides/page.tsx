import styles from "../listing.module.css";

export const metadata = { title: "Guides" };

export default function GuidesPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Trek guides</h1>
      <p className={styles.lead}>The existing guide library will be copied here as static pages before cutover.</p>
    </div>
  );
}
