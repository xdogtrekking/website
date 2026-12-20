import Link from "next/link";
import type { Category, Product } from "@/config/catalog";
import { categories as sampleCategories } from "@/config/catalog";
import { Shimmer } from "@/components/Shimmer";
import { ProductPhoto } from "./ProductPhoto";
import { buyPriceBand } from "./buyPrice";
import { productHref } from "./paths";
import { ProductRentPrice } from "./ProductRentPrice";
import styles from "./ProductCard.module.css";

/** Four cards is a stand-in until the results render. UNVERIFIED, not the catalog size. */
export function ProductGridHold() {
  return (
    <div className={styles.grid} aria-busy="true">
      {["one", "two", "three", "four"].map((key) => (
        <div key={key} className={styles.card} aria-hidden="true">
          <Shimmer className={styles.photoHold} />
          <div className={styles.body}>
            <Shimmer className={styles.lineHold} />
            <Shimmer className={styles.lineShort} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProductGrid({
  products,
  categories = sampleCategories,
  collectionId,
  flat = false,
}: {
  products: Product[];
  categories?: Category[];
  collectionId?: string;
  flat?: boolean;
}) {
  if (products.length === 0) {
    return <p className={styles.empty}>Nothing in this list yet. Check back after the catalog publish.</p>;
  }
  return (
    <div className={styles.grid}>
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          categories={categories}
          collectionId={collectionId}
          priority={index < 2}
          flat={flat}
        />
      ))}
    </div>
  );
}

function cardBadge(label: string | undefined): "New" | "Popular" | null {
  if (!label) return null;
  const text = label.toLowerCase();
  if (text.includes("new")) return "New";
  if (text.includes("popular")) return "Popular";
  return null;
}

function ProductCard({
  product,
  categories,
  collectionId,
  priority,
  flat,
}: {
  product: Product;
  categories: Category[];
  collectionId?: string;
  priority?: boolean;
  flat?: boolean;
}) {
  const category = categories.find((item) => item.id === product.categoryId);
  const badge = cardBadge(product.label);
  return (
    <Link href={productHref(product.slug, collectionId)} className={flat ? `${styles.card} ${styles.flat}` : styles.card}>
      <div className={styles.photo}>
        <ProductPhoto product={product} priority={priority} />
        {badge === "New" ? <span className={`${styles.badge} ${styles.badgeNew}`}>New</span> : null}
        {badge === "Popular" ? <span className={`${styles.badge} ${styles.badgePopular}`}>Popular</span> : null}
      </div>
      <div className={styles.body}>
        <span className={styles.title}>{product.name}</span>
        {product.mode === "rent" ? (
          <span className={styles.price}>
            <ProductRentPrice product={product} collectionId={collectionId} />
          </span>
        ) : null}
        {product.buyPrice ? <span className={styles.price}>{buyPriceBand(product.buyPrice)}</span> : null}
        {product.mode === "buy" && !product.buyPrice && product.priceBand ? (
          <span className={styles.price}>{product.priceBand}</span>
        ) : null}
        {category ? <span className={styles.meta}>{category.name}</span> : null}
      </div>
    </Link>
  );
}
