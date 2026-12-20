import type { Metadata } from "next";
import { CategoryPills } from "@/products/CategoryPills";
import { ProductGrid } from "@/products/ProductCard";
import { SearchHero } from "@/products/SearchHero";
import { featuredProducts } from "@/config/catalog";
import { siteConfig } from "@/config/site";
import { logoShareMetadata } from "@/products/shareMetadata";
import { loadStoreCatalog } from "@/products/storeCatalog";
import { WhatsAppShare } from "@/products/WhatsAppShare";
import styles from "./page.module.css";

export const metadata: Metadata = {
  ...logoShareMetadata(siteConfig.brand.name, siteConfig.brand.tagline, "/"),
  title: { absolute: siteConfig.brand.name },
};

export default async function HomePage() {
  const catalog = await loadStoreCatalog();
  return (
    <>
      <SearchHero />
      <div className="container">
        <CategoryPills categories={catalog.categories} />
        <section className={styles.section} aria-labelledby="featured-title">
          <h2 id="featured-title" className={styles.sectionTitle}>
            Featured for the trail
          </h2>
          <ProductGrid
            products={featuredProducts(catalog.products)}
            categories={catalog.categories}
            tags={catalog.tags}
            flat
          />
        </section>
      </div>
      <WhatsAppShare kind="store" name={siteConfig.brand.name} path="/" />
    </>
  );
}
