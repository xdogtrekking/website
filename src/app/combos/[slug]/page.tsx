import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddComboToCart } from "@/cart/AddComboToCart";
import { ProductGrid } from "@/products/ProductCard";
import { CatalogueMedia } from "@/products/CatalogueMedia";
import { CatalogueSeoCopy } from "@/products/CatalogueSeoCopy";
import { WhatsAppShare } from "@/products/WhatsAppShare";
import { comboByPageSlug, productById } from "@/config/catalog";
import { siteConfig } from "@/config/site";
import { comboHref, withMissingSlug } from "@/products/paths";
import { descriptionPlainText } from "@/products/productDescription";
import { catalogueNotFoundTitle } from "@/products/CatalogueNotFound";
import { shareMetadata, storedOrFirstPhotoShareUrl } from "@/products/shareMetadata";
import { listingCombo, listingProduct, loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  return withMissingSlug(catalog.combos.map((item) => ({ slug: item.pageSlug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const combo = comboByPageSlug(slug, catalog.combos);
  if (!combo) return { title: catalogueNotFoundTitle("combo") };
  const description = combo.seo?.description ? descriptionPlainText(combo.seo.description) : siteConfig.brand.tagline;
  return shareMetadata({
    title: combo.name,
    description,
    path: comboHref(combo.pageSlug),
    image: storedOrFirstPhotoShareUrl(combo.ogImageUrl, combo.photos),
    imageAlt: combo.name,
  });
}

export default async function ComboPage({ params }: Props) {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const combo = comboByPageSlug(slug, catalog.combos);
  if (!combo) notFound();
  const members = combo.productIds
    .map((id) => productById(id, catalog.products))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .map(listingProduct);
  const photos = combo.photos ?? [];

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.stack}>
        <div className={`${styles.stack} ${styles.product}`}>
          {photos.length > 0 ? <CatalogueMedia name={combo.name} photos={photos} /> : null}
          <div>
            <h1 className={styles.title}>{combo.name}</h1>
            {combo.priceBand ? <p className={styles.lead}>{combo.priceBand}</p> : null}
            <p className={styles.lead}>This combo is priced as one pack.</p>
            <AddComboToCart combo={listingCombo(combo)} />
          </div>
        </div>
        <ProductGrid products={members} categories={catalog.categories} tags={catalog.tags} flat />
        <CatalogueSeoCopy seo={combo.seo} />
      </div>
      <WhatsAppShare kind="combo" name={combo.name} path={comboHref(combo.pageSlug)} />
    </div>
  );
}
