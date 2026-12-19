import Link from "next/link";
import { collectionDiscountLabel, collectionHref } from "@/collections/collections";
import { loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../listing.module.css";

export const metadata = { title: "Collections" };

export default async function CollectionsIndexPage() {
  const catalog = await loadStoreCatalog();
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Collections</h1>
      <p className={styles.lead}>Curated gear lists, including sales and trip kits.</p>
      {catalog.collections.length === 0 ? (
        <p className={styles.lead}>No collections are listed yet.</p>
      ) : (
        <ul className={styles.list}>
          {catalog.collections.map((item) => {
            const discount = collectionDiscountLabel(item.discount);
            return (
              <li key={item.id}>
                <Link href={collectionHref(item.pageSlug)}>
                  {item.name}
                  {discount ? ` · ${discount}` : ""}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
