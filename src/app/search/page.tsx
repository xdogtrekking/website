import { Suspense } from "react";
import { Filters } from "@/components/Filters";
import { ProductGridHold } from "@/components/ProductCard";
import { SearchResults } from "@/components/SearchResults";
import styles from "../listing.module.css";

export const metadata = { title: "Search" };

export default function SearchPage() {
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Search</h1>
      <p className={styles.lead}>
        Filter the published catalog in the browser. MiniSearch replaces this match once the index is wired.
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
