import type { Metadata } from "next";
import { PathRedirect } from "@/products/PathRedirect";
import { productHref } from "@/products/paths";
import { loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  const params = catalog.products.map((item) => ({ slug: item.slug }));
  return params.length > 0 ? params : [{ slug: "_" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: "Product", alternates: { canonical: productHref(slug) } };
}

export default async function LegacyProductPage({ params }: Props) {
  const { slug } = await params;
  return (
    <div className={`container ${styles.page}`}>
      <PathRedirect href={productHref(slug)} />
    </div>
  );
}
