import type { CatalogueSeo } from "@/config/catalog";
import { ProductDescription } from "./ProductDescription";
import styles from "./ProductDescription.module.css";
import listing from "@/app/listing.module.css";

/** Collection and combo SEO. Same four keys as the product page copy: description, features, whyRent, howToRent. */
export function CatalogueSeoCopy({ seo }: { seo?: CatalogueSeo }) {
  if (!seo) return null;
  const features = seo.features ?? [];
  if (!seo.description && features.length === 0 && !seo.whyRent && !seo.howToRent) return null;

  return (
    <div className={listing.productDescription}>
      {seo.description ? <ProductDescription description={seo.description} /> : null}
      {features.length > 0 ? (
        <div className={styles.description}>
          <h2>Features</h2>
          <ul>
            {features.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {seo.whyRent ? (
        <div className={styles.description}>
          <h2>Why to rent</h2>
          <ProductDescription description={seo.whyRent} />
        </div>
      ) : null}
      {seo.howToRent ? (
        <div className={styles.description}>
          <h2>How to rent</h2>
          <ProductDescription description={seo.howToRent} />
        </div>
      ) : null}
    </div>
  );
}
