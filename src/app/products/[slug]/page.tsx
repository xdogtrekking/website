import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductPageCart } from "@/cart/ProductPageCart";
import { ProductDescription } from "@/products/ProductDescription";
import { ProductMedia } from "@/products/ProductMedia";
import { ProductMembership } from "@/products/ProductMembership";
import { descriptionPlainText } from "@/products/productDescription";
import { WhatsAppShare } from "@/products/WhatsAppShare";
import { shareOfferFromFlags } from "@/products/whatsappShare";
import { productBySlug } from "@/config/catalog";
import { siteConfig } from "@/config/site";
import { productHref, withMissingSlug } from "@/products/paths";
import { catalogueNotFoundTitle } from "@/products/CatalogueNotFound";
import { productShareUrl, shareMetadata } from "@/products/shareMetadata";
import { listingProduct, loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  return withMissingSlug(catalog.products.map((item) => ({ slug: item.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const product = productBySlug(slug, catalog.products);
  if (!product) return { title: catalogueNotFoundTitle("product") };

  const description = product.description ? descriptionPlainText(product.description) : siteConfig.brand.tagline;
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
  return (
    <div className={`container ${styles.page}`}>
      <div className={`${styles.stack} ${styles.product}`}>
        <ProductMedia product={product} tags={catalog.tags} />
        <div>
          <h1 className={styles.title}>{product.name}</h1>
          <ProductMembership
            product={product}
            categories={catalog.categories}
            collections={catalog.collections}
          />
          <ProductPageCart product={listingProduct(product)} />
        </div>
      </div>
      {product.description ? (
        <div className={styles.productDescription}>
          <ProductDescription description={product.description} />
        </div>
      ) : null}
      <WhatsAppShare
        kind="product"
        name={product.name}
        path={productHref(product.slug)}
        offer={shareOfferFromFlags(product.buy, product.rent)}
      />
    </div>
  );
}
