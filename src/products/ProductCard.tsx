import Link from "next/link";
import type { Category, GearTag, Product } from "@/config/catalog";
import { listingProduct } from "./storeCatalog";
import { categories as sampleCategories } from "@/config/catalog";
import { Shimmer } from "@/components/Shimmer";
import { ProductPhoto } from "./ProductPhoto";
import { ProductTagMarks } from "./ProductTagMarks";
import { buyPriceBand } from "./buyPrice";
import { productHref } from "./paths";
import { ProductRentPrice } from "./ProductRentPrice";
import { ProductCardQuickAdd } from "./ProductCardQuickAdd";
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
  tags = [],
  collectionId,
  flat = false,
  scroll = true,
  catalogView = false,
}: {
  products: Product[];
  categories?: Category[];
  tags?: GearTag[];
  collectionId?: string;
  flat?: boolean;
  scroll?: boolean;
  /** Landing, All gear, and category grids follow the stored big / square / list view. */
  catalogView?: boolean;
}) {
  if (products.length === 0) {
    return <p className={styles.empty}>Nothing in this list yet. Check back after the catalog publish.</p>;
  }
  return (
    <div className={catalogView ? `${styles.grid} ${styles.catalog}` : styles.grid}>
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={listingProduct(product)}
          categories={categories}
          tags={tags}
          collectionId={collectionId}
          priority={index < 2}
          flat={flat}
          scroll={scroll}
          quickAdd={catalogView}
        />
      ))}
    </div>
  );
}

function ProductCard({
  product,
  categories,
  tags,
  collectionId,
  priority,
  flat,
  scroll = true,
  quickAdd = false,
}: {
  product: Product;
  categories: Category[];
  tags: GearTag[];
  collectionId?: string;
  priority?: boolean;
  flat?: boolean;
  scroll?: boolean;
  quickAdd?: boolean;
}) {
  const category = categories.find((item) => item.id === product.categoryId);
  const href = productHref(product.slug, collectionId);
  const cardClass = flat ? `${styles.card} ${styles.flat}` : styles.card;
  const body = (
    <div className={styles.body}>
      <span className={styles.title}>{product.name}</span>
      {product.mode === "rent" ? (
        <span className={styles.price}>
          <ProductRentPrice product={product} />
        </span>
      ) : null}
      {product.buyPrice ? <span className={styles.price}>{buyPriceBand(product.buyPrice)}</span> : null}
      {product.mode === "buy" && !product.buyPrice && product.priceBand ? (
        <span className={styles.price}>{product.priceBand}</span>
      ) : null}
      {category ? <span className={styles.meta}>{category.name}</span> : null}
    </div>
  );
  if (!quickAdd) {
    return (
      <Link href={href} scroll={scroll} className={cardClass}>
        <div className={styles.photo}>
          <ProductPhoto product={product} priority={priority} />
          <ProductTagMarks product={product} tags={tags} />
        </div>
        {body}
      </Link>
    );
  }
  return (
    <article className={cardClass}>
      <Link href={href} scroll={scroll} className={styles.media}>
        <div className={styles.photo}>
          <ProductPhoto product={product} priority={priority} />
          <ProductTagMarks product={product} tags={tags} />
        </div>
        {body}
      </Link>
      <ProductCardQuickAdd product={product} />
    </article>
  );
}
