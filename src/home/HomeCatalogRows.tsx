import type { StoreCatalog } from "@/products/storeCatalog";
import { productsForLabel } from "@/config/catalog";
import { CollectionGrid } from "@/collections/CollectionGrid";
import { ComboGrid } from "@/combos/ComboGrid";
import { ProductGrid } from "@/products/ProductCard";
import { HomeAllGearGrid } from "./HomeAllGearGrid";
import { ProductGridSwitch } from "@/products/ProductGridSwitch";
import { compareTagDisplayOrder } from "@/products/publishedTags";
import styles from "@/app/page.module.css";

/** Landing rows from `catalog.tags` (published tags query). Empty tags are omitted. Then collections, then combos. */
export function HomeCatalogRows({ catalog }: { catalog: StoreCatalog }) {
  const labelRows = catalog.tags
    .slice()
    .sort(compareTagDisplayOrder)
    .map((tag) => ({ tag, products: productsForLabel(tag, catalog.products) }))
    .filter((row) => row.products.length > 0);

  const productRows =
    labelRows.length > 0
      ? labelRows.map((row) => ({
          id: row.tag.id,
          title: row.tag.sectionTitle || row.tag.name,
          products: row.products,
        }))
      : catalog.products.length > 0
        ? [{ id: "all-gear", title: "All gear", products: catalog.products }]
        : [];

  return (
    <>
      {productRows.length > 0 ? <ProductGridSwitch /> : null}
      {productRows.map((row) => (
        <section key={row.id} className={styles.section}>
          <h2 className={styles.sectionTitle}>{row.title}</h2>
          {row.id === "all-gear" ? (
            <HomeAllGearGrid products={row.products} categories={catalog.categories} tags={catalog.tags} />
          ) : (
            <ProductGrid
              products={row.products}
              categories={catalog.categories}
              tags={catalog.tags}
              flat
              scroll={false}
              catalogView
            />
          )}
        </section>
      ))}
      {catalog.collections.length > 0 ? (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>
            Curated Collections
          </h2>
          <CollectionGrid collections={catalog.collections} products={catalog.products} />
        </section>
      ) : null}
      {catalog.combos.length > 0 ? (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Combos</h2>
          <ComboGrid combos={catalog.combos} tags={catalog.tags} />
        </section>
      ) : null}
    </>
  );
}
