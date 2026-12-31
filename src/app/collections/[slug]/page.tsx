import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionCartAdds } from "@/cart/CollectionCartAdds";
import { CollectionHero } from "@/collections/CollectionHero";
import { collectionByPageSlug, collectionHref, productsForCollection } from "@/collections/collections";
import { ProductGrid } from "@/products/ProductCard";
import { CatalogueSeoCopy } from "@/products/CatalogueSeoCopy";
import { WhatsAppShare } from "@/products/WhatsAppShare";
import { siteConfig } from "@/config/site";
import { descriptionPlainText } from "@/products/productDescription";
import { collectionShareUrl, shareMetadata } from "@/products/shareMetadata";
import { withMissingSlug } from "@/products/paths";
import { catalogueNotFoundTitle } from "@/products/CatalogueNotFound";
import { listingProduct, loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../listing.module.css";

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
  const members = productsForCollection(collection.id, catalog.products).map(listingProduct);
  const hero = (collection.photos ?? []).find((photo) => photo.url.length > 0);

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.stack}>
        {hero ? <CollectionHero name={collection.name} url={hero.url} /> : null}
        <h1 className={styles.title}>{collection.name}</h1>
        <ProductGrid
          products={members}
          categories={catalog.categories}
          tags={catalog.tags}
          collectionId={collection.id}
          flat
        />
        <CollectionCartAdds products={members} collectionId={collection.id} />
        <CatalogueSeoCopy seo={collection.seo} />
      </div>
      <WhatsAppShare kind="collection" name={collection.name} path={collectionHref(collection.pageSlug)} />
    </div>
  );
}
