import { siteConfig } from "@/config/site";
import { Icon } from "@/components/Icon";
import styles from "../listing.module.css";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  const { contact } = siteConfig;

  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Contact</h1>
      <p className={styles.lead}>Phone, email, and address.</p>
      <ul className={styles.list}>
        <li className={styles.contactRow}>
          <Icon name="phone" size={18} />
          <a href={`tel:${contact.phoneTel}`}>{contact.phoneDisplay}</a>
        </li>
        <li className={styles.contactRow}>
          <Icon name="email" size={18} />
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
        </li>
        <li className={styles.contactRow}>
          <Icon name="map-pin" size={18} />
          <span className={styles.contactLines}>
            {contact.addressLines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </span>
        </li>
      </ul>
    </div>
  );
}
