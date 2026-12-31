import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryPills } from "@/products/CategoryPills";
import { Filters } from "@/products/Filters";
import { ProductGrid } from "@/products/ProductCard";
import { ProductGridSwitch } from "@/products/ProductGridSwitch";
import { SearchHero } from "@/products/SearchHero";
import { WhatsAppShare } from "@/products/WhatsAppShare";
import { categoryBySlug, productsForCategory } from "@/config/catalog";
import { siteConfig } from "@/config/site";
import { categoryHref, withMissingSlug } from "@/products/paths";
import { catalogueNotFoundTitle } from "@/products/CatalogueNotFound";
import { logoShareMetadata } from "@/products/shareMetadata";
import { listingCatalog, loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  return withMissingSlug(catalog.categories.map((item) => ({ slug: item.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const category = categoryBySlug(slug, catalog.categories);
  if (!category) return { title: catalogueNotFoundTitle("category") };
  return logoShareMetadata(
    category.name,
    category.blurb ?? siteConfig.brand.tagline,
    categoryHref(category.slug),
  );
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const catalog = listingCatalog(await loadStoreCatalog());
  const category = categoryBySlug(slug, catalog.categories);
  if (!category) notFound();

  return (
    <>
      <SearchHero placeholder={`Search in ${category.name}`} categoryName={category.name} />
      <div className="container">
        <CategoryPills categories={catalog.categories} active={category.slug} />
        <h1 className={styles.title}>{category.name}</h1>
        <p className={styles.lead}>{category.blurb ?? "Gear in this category."}</p>
        <div className={styles.stack}>
          <div className={styles.listingTools}>
            <Filters />
            <ProductGridSwitch />
          </div>
          <ProductGrid
            products={productsForCategory(slug, catalog.products, catalog.categories)}
            categories={catalog.categories}
            tags={catalog.tags}
            flat
            catalogView
          />
        </div>
        <WhatsAppShare kind="category" name={category.name} path={categoryHref(category.slug)} />
      </div>
    </>
  );
}
