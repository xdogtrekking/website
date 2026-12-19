import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/products/ProductCard";
import { comboByPageSlug, productById } from "@/config/catalog";
import { siteConfig } from "@/config/site";
import { comboHref } from "@/products/paths";
import { shareMetadata, storedOrFirstPhotoShareUrl } from "@/products/shareMetadata";
import { loadStoreCatalog } from "@/products/storeCatalog";
import styles from "../../../listing.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const catalog = await loadStoreCatalog();
  const params = catalog.combos.map((item) => ({ slug: item.pageSlug }));
  return params.length > 0 ? params : [{ slug: "_" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const combo = comboByPageSlug(slug, catalog.combos);
  if (!combo) return { title: "Combo" };
  return shareMetadata({
    title: combo.name,
    description: siteConfig.brand.tagline,
    path: comboHref(combo.pageSlug),
    image: storedOrFirstPhotoShareUrl(combo.ogImageUrl, combo.photos),
    imageAlt: combo.name,
  });
}

export default async function ComboPage({ params }: Props) {
  const { slug } = await params;
  const catalog = await loadStoreCatalog();
  const combo = comboByPageSlug(slug, catalog.combos);
  if (!combo) notFound();
  const members = combo.productIds
    .map((id) => productById(id, catalog.products))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const photo = combo.photos?.[0]?.url;

  return (
    <div className={`container ${styles.page}`}>
      <div className={`${styles.stack} ${styles.product}`}>
        {photo ? (
          <div className={styles.frame}>
            <img src={photo} alt={combo.name} />
          </div>
        ) : null}
        <div>
          <h1 className={styles.title}>{combo.name}</h1>
          {combo.priceBand ? <p className={styles.lead}>{combo.priceBand}</p> : null}
          <p className={styles.lead}>This combo is priced as one pack.</p>
        </div>
      </div>
      <ProductGrid products={members} categories={catalog.categories} />
    </div>
  );
}
