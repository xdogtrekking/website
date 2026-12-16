import Link from "next/link";
import { siteConfig } from "@/config/site";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div>
          <p className={styles.brand}>{siteConfig.brand.name}</p>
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
            <li>
              <a href={`tel:${siteConfig.contact.phoneTel}`}>{siteConfig.contact.phoneDisplay}</a>
            </li>
            <li>
              <a href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a>
            </li>
            {siteConfig.contact.addressLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="container">
        <p className={styles.copy}>© {new Date().getFullYear()} {siteConfig.brand.name}</p>
      </div>
    </footer>
  );
}
