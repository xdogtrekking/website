import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddToCart } from "@/cart/AddToCart";
import { ProductMedia } from "@/products/ProductMedia";
import { productBySlug } from "@/config/catalog";
import { siteConfig } from "@/config/site";
import { productHref } from "@/products/paths";
import { productShareUrl, shareMetadata } from "@/products/shareMetadata";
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
  const catalog = await loadStoreCatalog();
  const product = productBySlug(slug, catalog.products);
  if (!product) return { title: "Product" };

  const description = product.description ?? siteConfig.brand.tagline;
  return shareMetadata({
    title: product.name,
    description,
    path: productHref(product.slug),
    image: productShareUrl(product),
    imageAlt: product.name,
  });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const product = productBySlug(slug, catalog.products);
  if (!product) notFound();
  const category = catalog.categories.find((item) => item.id === product.categoryId);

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
