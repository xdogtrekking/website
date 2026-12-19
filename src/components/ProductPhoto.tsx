import type { Product } from "@/config/catalog";
import { listingImageUrl } from "@/lib/productImages";
import { GearPhoto } from "./GearPhoto";
import styles from "./ProductPhoto.module.css";

const LISTING_SIZES = "(max-width: 479px) 100vw, (max-width: 743px) 50vw, (max-width: 949px) 33vw, 25vw";

type Props = {
  product: Product;
  priority?: boolean;
};

/** Listing card photo. Uses the 400×400 listingUrl, never the full-size PDP file when that listing file exists. */
export function ProductPhoto({ product, priority = false }: Props) {
  const src = listingImageUrl(product);
  if (!src) return <GearPhoto kind={product.categoryId} label={product.name} />;
  return (
    <img
      className={styles.photo}
      src={src}
      srcSet={`${src} 400w`}
      sizes={LISTING_SIZES}
      alt={product.name}
      width={400}
      height={400}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  );
}
