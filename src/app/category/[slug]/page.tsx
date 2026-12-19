import { CategoryPills } from "@/components/CategoryPills";
import { Filters } from "@/components/Filters";
import { ProductGrid } from "@/components/ProductCard";
import { categoryBySlug, categoryParams, productsForCategory } from "@/config/catalog";
import { loadStoreCatalog } from "@/lib/storeCatalog";
import styles from "../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return categoryParams;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  if (slug === "all") return { title: "All gear" };
  if (slug === "buy") return { title: "Buy" };
  return { title: categoryBySlug(slug)?.name ?? "Category" };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const category = slug === "all" || slug === "buy" ? undefined : categoryBySlug(slug);
  const title = slug === "all" ? "All gear" : slug === "buy" ? "Buy" : (category?.name ?? slug);
  const blurb =
    slug === "buy"
      ? "Gear you can buy."
      : (category?.blurb ?? "Gear in this category.");

  return (
    <div className={`container ${styles.page}`}>
      <CategoryPills active={category?.slug} embedded />
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.lead}>{blurb}</p>
      <div className={styles.stack}>
        <Filters />
        <ProductGrid products={productsForCategory(slug, catalog.products)} />
      </div>
    </div>
  );
}
