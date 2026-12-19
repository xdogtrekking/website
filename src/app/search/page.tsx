import { Suspense } from "react";
import { Filters } from "@/products/Filters";
import { ProductGridHold } from "@/products/ProductCard";
import { SearchResults } from "@/products/SearchResults";
import styles from "../listing.module.css";

export const metadata = { title: "Search" };

export default function SearchPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Search</h1>
      <p className={styles.lead}>
        Find gear by name.
      </p>
      <div className={styles.stack}>
        <Filters />
        <Suspense fallback={<ProductGridHold />}>
          <SearchResults />
        </Suspense>
      </div>
    </div>
  );
}
