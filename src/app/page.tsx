import { CategoryPills } from "@/components/CategoryPills";
import { ProductGrid } from "@/components/ProductCard";
import { SearchBar } from "@/components/SearchBar";
import { products } from "@/config/catalog";
import { siteConfig } from "@/config/site";
import styles from "./page.module.css";

export default function HomePage() {
  const featured = products.filter((item) => item.featured);
  return (
    <>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={`container ${styles.heroInner}`}>
          <p className={styles.kicker}>{siteConfig.brand.name}</p>
          <h1 id="hero-title" className={styles.title}>
            {siteConfig.brand.tagline}
          </h1>
          <p className={styles.support}>
            Find packs, tents, and boots for the dates you are walking. Reserve online and collect before you leave.
          </p>
          <SearchBar />
        </div>
      </section>
      <div className="container">
        <CategoryPills />
        <section className={styles.section} aria-labelledby="featured-title">
          <h2 id="featured-title" className={styles.sectionTitle}>
            Featured for the trail
          </h2>
          <ProductGrid products={featured} />
        </section>
      </div>
    </>
  );
}
