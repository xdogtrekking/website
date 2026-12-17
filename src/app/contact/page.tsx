import { siteConfig } from "@/config/site";
import styles from "../listing.module.css";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  const { contact } = siteConfig;

  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Contact</h1>
      <p className={styles.lead}>Phone, email, and address.</p>
      <ul className={styles.list}>
        <li>
          <a href={`tel:${contact.phoneTel}`}>{contact.phoneDisplay}</a>
        </li>
        <li>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
        </li>
        {contact.addressLines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
