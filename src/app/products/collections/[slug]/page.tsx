import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/ProductCard";
import {
  collectionByPageSlug,
  collectionDiscountLabel,
  productsForCollection,
} from "@/config/catalog";
import { loadStoreCatalog } from "@/lib/storeCatalog";
import styles from "../../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  const params = catalog.collections.map((item) => ({ slug: item.pageSlug }));
  // Static export needs at least one path when the list is empty.
  return params.length > 0 ? params : [{ slug: "_" }];
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  return { title: collectionByPageSlug(slug, catalog.collections)?.name ?? "Collection" };
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const collection = collectionByPageSlug(slug, catalog.collections);
  if (!collection) notFound();
  const discount = collectionDiscountLabel(collection.discount);

  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>{collection.name}</h1>
      <p className={styles.lead}>{discount ? `${discount} on this collection.` : "Gear in this collection."}</p>
      <ProductGrid products={productsForCollection(collection.id, catalog.products)} />
    </div>
  );
}
