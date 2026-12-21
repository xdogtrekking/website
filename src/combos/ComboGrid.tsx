import Link from "next/link";
import type { Combo, GearTag } from "@/config/catalog";
import { comboHref } from "@/products/paths";
import { ProductTagMarks } from "@/products/ProductTagMarks";
import styles from "@/products/ProductCard.module.css";
import { ComboRentPrice } from "./ComboRentPrice";
import { comboOptionImage } from "./combos";

/** Listing-sized combo cards. Listing image, name, and rent price. */
export function ComboGrid({ combos, tags }: { combos: Combo[]; tags: GearTag[] }) {
  if (combos.length === 0) return null;
  return (
    <div className={styles.grid}>
      {combos.map((combo, index) => {
        const image = comboOptionImage(combo);
        return (
          <Link
            key={combo.id}
            href={comboHref(combo.pageSlug)}
            scroll={false}
            className={`${styles.card} ${styles.flat}`}
          >
            <div className={styles.photo}>
              {image ? (
                <img
                  src={image}
                  alt={combo.name}
                  width={400}
                  height={400}
                  loading={index < 2 ? "eager" : "lazy"}
                  fetchPriority={index < 2 ? "high" : "auto"}
                  decoding="async"
                />
              ) : null}
              <ProductTagMarks product={combo} tags={tags} />
            </div>
            <div className={styles.body}>
              <span className={styles.title}>{combo.name}</span>
              <span className={styles.price}>
                <ComboRentPrice combo={combo} />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
