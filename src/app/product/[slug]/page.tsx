import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddToCart } from "@/cart/AddToCart";
import { ProductMedia } from "@/products/ProductMedia";
import { categories, productBySlug } from "@/config/catalog";
import { absoluteUrl, siteConfig } from "@/config/site";
import { openGraphImageUrl } from "@/products/productImages";
import { loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  return catalog.products.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const product = productBySlug(slug, catalog.products);
  if (!product) return { title: "Product" };

  const description = product.description ?? siteConfig.brand.tagline;
  const image = openGraphImageUrl(product);
  const url = absoluteUrl(`/product/${product.slug}/`);

  return {
    title: product.name,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: product.name,
      description,
      url,
      type: "website",
      siteName: siteConfig.brand.name,
      images: image ? [{ url: image, alt: product.name }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: product.name,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const product = productBySlug(slug, catalog.products);
  if (!product) notFound();
  const category = categories.find((item) => item.id === product.categoryId);

  return (
    <div className={`container ${styles.page}`}>
      <div className={`${styles.stack} ${styles.product}`}>
        <ProductMedia product={product} />
        <div>
          <p className={`${styles.lead} ${styles.category}`}>{category?.name}</p>
          <h1 className={styles.title}>{product.name}</h1>
          <p className={styles.lead}>{product.priceBand}</p>
          {product.description ? <p className={styles.lead}>{product.description}</p> : null}
          <AddToCart product={product} />
        </div>
      </div>
    </div>
  );
}
