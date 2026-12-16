import { Filters } from "@/components/Filters";
import { ProductGrid } from "@/components/ProductCard";
import { categoryBySlug, categoryParams, productsForCategory } from "@/config/catalog";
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
  const category = slug === "all" || slug === "buy" ? undefined : categoryBySlug(slug);
  const title = slug === "all" ? "All gear" : slug === "buy" ? "Buy" : (category?.name ?? slug);
  const blurb =
    slug === "buy"
      ? "Retail lines will appear here. Buy items skip rental dates at checkout."
      : (category?.blurb ?? "Everything currently in the catalog seed.");

  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.lead}>{blurb}</p>
      <div className={styles.stack}>
        <Filters />
        <ProductGrid products={productsForCategory(slug)} />
      </div>
    </div>
  );
}
