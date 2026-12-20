import { NavDates } from "@/nav/NavDates";
import { CategoryPills } from "@/products/CategoryPills";
import { Filters } from "@/products/Filters";
import { ProductGrid } from "@/products/ProductCard";
import { loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../listing.module.css";

export const metadata = { title: "All gear" };

export default async function ProductsIndexPage() {
  const catalog = await loadStoreCatalog();
  return (
    <div className={`container ${styles.page}`}>
      <CategoryPills categories={catalog.categories} embedded />
      <NavDates place="categories" />
      <h1 className={styles.title}>All gear</h1>
      <p className={styles.lead}>Published gear for rent and buy.</p>
      <div className={styles.stack}>
        <Filters />
        <ProductGrid products={catalog.products} categories={catalog.categories} />
      </div>
    </div>
  );
}
