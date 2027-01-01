import Link from "next/link";
import { siteConfig } from "@/config/site";
import { BrandMark } from "./BrandMark";
import { PublicContact } from "./PublicContact";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div>
          <p className={styles.brand}>
            <BrandMark size={40} />
            {siteConfig.brand.footerName}
          </p>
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
            <PublicContact rowClass={styles.contactRow} linesClass={styles.contactLines} />
          </ul>
        </div>
      </div>
      <div className="container">
        <p className={styles.copy}>© {new Date().getFullYear()} {siteConfig.brand.footerName}</p>
      </div>
    </footer>
  );
}
