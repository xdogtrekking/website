import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/products/ProductCard";
import { WhatsAppShare } from "@/products/WhatsAppShare";
import { combosForTag, productsForTag, tagByPageSlug } from "@/config/catalog";
import { siteConfig } from "@/config/site";
import { comboHref, tagHref, withMissingSlug } from "@/products/paths";
import { catalogueNotFoundTitle } from "@/products/CatalogueNotFound";
import { logoShareMetadata } from "@/products/shareMetadata";
import { listingCatalog, loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  return withMissingSlug(catalog.tags.map((item) => ({ slug: item.pageSlug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const tag = tagByPageSlug(slug, catalog.tags);
  if (!tag) return { title: catalogueNotFoundTitle("tag") };
  return logoShareMetadata(tag.name, siteConfig.brand.tagline, tagHref(tag.pageSlug));
}

export default async function TagPage({ params }: Props) {
  const { slug } = await params;
  const catalog = listingCatalog(await loadStoreCatalog());
  const tag = tagByPageSlug(slug, catalog.tags);
  if (!tag) notFound();
  const products = productsForTag(tag, catalog.products);
  const combos = combosForTag(tag, catalog.combos);
  const chipStyle =
    tag.backgroundColor || tag.textColor
      ? { background: tag.backgroundColor, color: tag.textColor }
      : undefined;

  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title} style={chipStyle}>
        {tag.name}
      </h1>
      <p className={styles.lead}>Gear with this tag.</p>
      <ProductGrid products={products} categories={catalog.categories} tags={catalog.tags} />
      {combos.length > 0 ? (
        <ul className={styles.list}>
          {combos.map((combo) => (
            <li key={combo.id}>
              <Link href={comboHref(combo.pageSlug)}>{combo.name}</Link>
            </li>
          ))}
        </ul>
      ) : null}
      <WhatsAppShare kind="tag" name={tag.name} path={tagHref(tag.pageSlug)} />
    </div>
  );
}
