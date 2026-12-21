import type { Metadata } from "next";
import { PathRedirect } from "@/products/PathRedirect";
import { categoryHref } from "@/products/paths";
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
  return { title: "Category", alternates: { canonical: categoryHref(slug) } };
}

export default async function LegacyProductsCategoryPage({ params }: Props) {
  const { slug } = await params;
  return (
    <div className={`container ${styles.page}`}>
      <PathRedirect href={categoryHref(slug)} />
    </div>
  );
}
