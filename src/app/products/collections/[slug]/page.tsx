import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionCartAdds } from "@/cart/CollectionCartAdds";
import { ProductGrid } from "@/products/ProductCard";
import { WhatsAppShare } from "@/products/WhatsAppShare";
import {
  collectionByPageSlug,
  collectionDiscountLabel,
  collectionHref,
  productsForCollection,
} from "@/collections/collections";
import { siteConfig } from "@/config/site";
import { collectionShareUrl, shareMetadata } from "@/products/shareMetadata";
import { withMissingSlug } from "@/products/paths";
import { catalogueNotFoundTitle } from "@/products/CatalogueNotFound";
import { loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  return withMissingSlug(catalog.collections.map((item) => ({ slug: item.pageSlug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const collection = collectionByPageSlug(slug, catalog.collections);
  if (!collection) return { title: catalogueNotFoundTitle("collection") };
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
  const members = productsForCollection(collection.id, catalog.products);

  return (
    <div className={`container ${styles.page}`}>
      {photo ? (
        <div className={styles.frame}>
          <img src={photo} alt={collection.name} />
        </div>
      ) : null}
      <h1 className={styles.title}>{collection.name}</h1>
      <p className={styles.lead}>{discount ? `${discount} on this collection.` : "Gear in this collection."}</p>
      <ProductGrid products={members} categories={catalog.categories} tags={catalog.tags} collectionId={collection.id} />
      <CollectionCartAdds products={members} collectionId={collection.id} />
      <WhatsAppShare kind="collection" name={collection.name} path={collectionHref(collection.pageSlug)} />
    </div>
  );
}
