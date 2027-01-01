import type { Product } from "@/config/catalog";
import { listingImageUrl } from "./productImages";
import { GearPhoto } from "./GearPhoto";
import styles from "./ProductPhoto.module.css";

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
      alt={product.name}
      width={400}
      height={400}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
    />
  );
}
