import Link from "next/link";
import type { Product } from "@/config/catalog";
import { categories } from "@/config/catalog";
import { GearPhoto } from "./GearPhoto";
import styles from "./ProductCard.module.css";

export function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return <p className={styles.sub}>Nothing in this list yet. Check back after the catalog publish.</p>;
  }
  return (
    <div className={styles.grid}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

function ProductCard({ product }: { product: Product }) {
  const category = categories.find((item) => item.id === product.categoryId);
  return (
    <Link href={`/product/${product.slug}/`} className={styles.card}>
      <div className={styles.photo}>
        <GearPhoto kind={product.categoryId} label={product.name} />
      </div>
      <div className={styles.meta}>
        <div className={styles.nameRow}>
          <span className={styles.name}>{product.name}</span>
          {product.label ? <span className={styles.label}>{product.label}</span> : null}
        </div>
        <span className={styles.sub}>{category?.name}</span>
        <span className={styles.sub}>{product.priceBand}</span>
      </div>
    </Link>
  );
}
