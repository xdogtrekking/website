import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/products/ProductCard";
import {
  collectionByPageSlug,
  collectionDiscountLabel,
  collectionHref,
  productsForCollection,
} from "@/collections/collections";
import { siteConfig } from "@/config/site";
import { collectionShareUrl, shareMetadata } from "@/products/shareMetadata";
import { loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  const params = catalog.collections.map((item) => ({ slug: item.pageSlug }));
  // Static export needs at least one path when the list is empty.
  return params.length > 0 ? params : [{ slug: "_" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const collection = collectionByPageSlug(slug, catalog.collections);
  if (!collection) return { title: "Collection" };
  return shareMetadata({
    title: collection.name,
    description: siteConfig.brand.tagline,
    path: collectionHref(collection.pageSlug),
    image: collectionShareUrl(collection),
    imageAlt: collection.name,
  });
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const collection = collectionByPageSlug(slug, catalog.collections);
  if (!collection) notFound();
  const discount = collectionDiscountLabel(collection.discount);
  const photo = collection.photos?.[0]?.url;

  return (
    <div className={`container ${styles.page}`}>
      {photo ? (
        <div className={styles.frame}>
          <img src={photo} alt={collection.name} />
        </div>
      ) : null}
      <h1 className={styles.title}>{collection.name}</h1>
      <p className={styles.lead}>{discount ? `${discount} on this collection.` : "Gear in this collection."}</p>
      <ProductGrid
        products={productsForCollection(collection.id, catalog.products)}
        categories={catalog.categories}
      />
    </div>
  );
}
