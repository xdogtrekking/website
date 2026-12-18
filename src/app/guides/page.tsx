import styles from "../listing.module.css";

export const metadata = { title: "Guides" };

export default function GuidesPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Trek guides</h1>
      <p className={styles.lead}>Route notes will be added here.</p>
    </div>
  );
}
