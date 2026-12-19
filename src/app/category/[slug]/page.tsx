import type { Metadata } from "next";
import { PathRedirect } from "@/products/PathRedirect";
import { categoryHref, productsIndexHref } from "@/products/paths";
import { loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

function legacyCategoryHref(slug: string): string {
  if (slug === "all" || slug === "buy") return productsIndexHref();
  return categoryHref(slug);
}

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  return [{ slug: "all" }, { slug: "buy" }, ...catalog.categories.map((item) => ({ slug: item.slug }))];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: "Category", alternates: { canonical: legacyCategoryHref(slug) } };
}

export default async function LegacyCategoryPage({ params }: Props) {
  const { slug } = await params;
  return (
    <div className={`container ${styles.page}`}>
      <PathRedirect href={legacyCategoryHref(slug)} />
    </div>
  );
}
