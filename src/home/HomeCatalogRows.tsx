import type { StoreCatalog } from "@/products/storeCatalog";
import { productsForLabel } from "@/config/catalog";
import { CollectionGrid } from "@/collections/CollectionGrid";
import { ProductGrid } from "@/products/ProductCard";
import { compareTagDisplayOrder } from "@/products/publishedTags";
import styles from "@/app/page.module.css";

/** Landing rows from `catalog.tags` (published tags query). Empty tags are omitted. Then every collection. */
export function HomeCatalogRows({ catalog }: { catalog: StoreCatalog }) {
  const labelRows = catalog.tags
    .slice()
    .sort(compareTagDisplayOrder)
    .map((tag) => ({ tag, products: productsForLabel(tag, catalog.products) }))
    .filter((row) => row.products.length > 0);

  return (
    <>
      {labelRows.map(({ tag, products }) => {
        const headingId = `home-label-${tag.pageSlug}`;
        return (
          <section key={tag.id} className={styles.section} aria-labelledby={headingId}>
            <h2 id={headingId} className={styles.sectionTitle}>
              {tag.sectionTitle || tag.name}
            </h2>
            <ProductGrid
              products={products}
              categories={catalog.categories}
              tags={catalog.tags}
              flat
            />
          </section>
        );
      })}
      {catalog.collections.length > 0 ? (
        <section className={styles.section} aria-labelledby="home-collections">
          <h2 id="home-collections" className={styles.sectionTitle}>
            Curated Collections
          </h2>
          <CollectionGrid collections={catalog.collections} products={catalog.products} />
        </section>
      ) : null}
    </>
  );
}
