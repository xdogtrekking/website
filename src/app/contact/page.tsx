import { PublicContact } from "@/nav/PublicContact";
import styles from "../listing.module.css";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Contact</h1>
      <p className={styles.lead}>Phone, email, address, GST, and website.</p>
      <ul className={styles.list}>
        <PublicContact rowClass={styles.contactRow} linesClass={styles.contactLines} />
      </ul>
    </div>
  );
}
