import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionCartAdds } from "@/cart/CollectionCartAdds";
import { ProductGrid } from "@/products/ProductCard";
import { CatalogueMedia } from "@/products/CatalogueMedia";
import { CatalogueSeoCopy } from "@/products/CatalogueSeoCopy";
import { WhatsAppShare } from "@/products/WhatsAppShare";
import { collectionByPageSlug, collectionHref, productsForCollection } from "@/collections/collections";
import { siteConfig } from "@/config/site";
import { descriptionPlainText } from "@/products/productDescription";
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
  const description = collection.seo?.description
    ? descriptionPlainText(collection.seo.description)
    : siteConfig.brand.tagline;
  return shareMetadata({
    title: collection.name,
    description,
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
  const members = productsForCollection(collection.id, catalog.products);
  const photos = collection.photos ?? [];

  return (
    <div className={`container ${styles.page}`}>
      <div className={`${styles.stack} ${styles.product}`}>
        {photos.length > 0 ? <CatalogueMedia name={collection.name} photos={photos} /> : null}
        <div>
          <h1 className={styles.title}>{collection.name}</h1>
          <p className={styles.lead}>Gear in this collection.</p>
        </div>
      </div>
      <CatalogueSeoCopy seo={collection.seo} />
      <ProductGrid products={members} categories={catalog.categories} tags={catalog.tags} collectionId={collection.id} />
      <CollectionCartAdds products={members} collectionId={collection.id} />
      <WhatsAppShare kind="collection" name={collection.name} path={collectionHref(collection.pageSlug)} />
    </div>
  );
}
