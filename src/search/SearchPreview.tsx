import Link from "next/link";
import type { CatalogProductRow } from "@/products/catalogJsonTypes";
import { rupees } from "@/cart/rentalPrice";
import { productHref } from "@/products/paths";
import styles from "./SearchPreview.module.css";

function priceLabel(row: CatalogProductRow) {
  const day = row.dayPrices?.[0];
  if (!day) return null;
  const days = day.days === 1 ? "1 day" : `${day.days} days`;
  if (day.discountedPrice != null) {
    return (
      <span className={styles.price}>
        {days}{" "}
        <span className={styles.was}>{rupees(day.price)}</span> {rupees(day.discountedPrice)}
      </span>
    );
  }
  return (
    <span className={styles.price}>
      {days} {rupees(day.price)}
    </span>
  );
}

export function SearchPreview({ rows }: { rows: CatalogProductRow[] }) {
  if (rows.length === 0) {
    return <p className={styles.empty}>No matching gear.</p>;
  }

  return (
    <ul className={styles.list} role="listbox">
      {rows.map((row) => (
        <li key={row.pageSlug}>
          <Link className={styles.row} href={productHref(row.pageSlug)}>
            <span className={styles.photo}>
              {row.ogImageUrl ? <img src={row.ogImageUrl} alt="" width={48} height={48} /> : null}
            </span>
            <span className={styles.body}>
              <span className={styles.name}>{row.name}</span>
              {priceLabel(row)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
