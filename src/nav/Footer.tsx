import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Icon } from "@/components/Icon";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div>
          <p className={styles.brand}>{siteConfig.brand.footerName}</p>
          <p className={styles.muted}>{siteConfig.brand.tagline}</p>
        </div>
        <div>
          <p className={styles.heading}>Explore</p>
          <ul className={styles.list}>
            {siteConfig.nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={styles.heading}>Contact</p>
          <ul className={styles.list}>
            <li className={styles.contactRow}>
              <Icon name="phone" size={18} />
              <a href={`tel:${siteConfig.contact.phoneTel}`}>{siteConfig.contact.phoneDisplay}</a>
            </li>
            <li className={styles.contactRow}>
              <Icon name="email" size={18} />
              <a href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a>
            </li>
            <li className={styles.contactRow}>
              <Icon name="map-pin" size={18} />
              <span className={styles.contactLines}>
                {siteConfig.contact.addressLines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </span>
            </li>
          </ul>
        </div>
      </div>
      <div className="container">
        <p className={styles.copy}>© {new Date().getFullYear()} {siteConfig.brand.footerName}</p>
      </div>
    </footer>
  );
}
