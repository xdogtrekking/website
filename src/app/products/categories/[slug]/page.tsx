import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryPills } from "@/products/CategoryPills";
import { Filters } from "@/products/Filters";
import { ProductGrid } from "@/products/ProductCard";
import { categoryBySlug, productsForCategory } from "@/config/catalog";
import { siteConfig } from "@/config/site";
import { categoryHref } from "@/products/paths";
import { logoShareMetadata } from "@/products/shareMetadata";
import { loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  const params = catalog.categories.map((item) => ({ slug: item.slug }));
  return params.length > 0 ? params : [{ slug: "_" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const category = categoryBySlug(slug, catalog.categories);
  return logoShareMetadata(
    category?.name ?? "Category",
    category?.blurb ?? siteConfig.brand.tagline,
    categoryHref(category?.slug ?? slug),
  );
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const category = categoryBySlug(slug, catalog.categories);
  if (!category) notFound();

  return (
    <div className={`container ${styles.page}`}>
      <CategoryPills categories={catalog.categories} active={category.slug} embedded />
      <h1 className={styles.title}>{category.name}</h1>
      <p className={styles.lead}>{category.blurb ?? "Gear in this category."}</p>
      <div className={styles.stack}>
        <Filters />
        <ProductGrid
          products={productsForCategory(slug, catalog.products, catalog.categories)}
          categories={catalog.categories}
        />
      </div>
    </div>
  );
}
