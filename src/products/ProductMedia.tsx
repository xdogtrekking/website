"use client";

import { useState } from "react";
import type { Product } from "@/config/catalog";
import { pdpImageUrls } from "./productImages";
import { GearPhoto } from "./GearPhoto";
import styles from "@/app/listing.module.css";

/** PDP media. Main frame and opened file use the full-size url. The frame stays on this page. */
export function ProductMedia({ product }: { product: Product }) {
  const photos = pdpImageUrls(product);
  const [index, setIndex] = useState(0);
  const current = photos[index] ?? photos[0];

  if (!current) {
    return (
      <div className={styles.frame}>
        <GearPhoto kind={product.categoryId} label={product.name} />
      </div>
    );
  }

  const thumbs = product.photos ?? [];

  return (
    <div className={styles.stack}>
      <div className={styles.frame}>
        <img src={current} alt={product.name} fetchPriority="high" decoding="async" />
      </div>
      {thumbs.length > 1 ? (
        <div className={styles.thumbs}>
          {thumbs.map((photo, photoIndex) => {
            const thumbSrc = photo.listingUrl || photo.url;
            return (
              <button
                key={`${photo.url}-${photoIndex}`}
                type="button"
                className={styles.thumb}
                data-selected={photoIndex === index ? "true" : "false"}
                onClick={() => setIndex(photoIndex)}
                aria-label={`${product.name} photo ${photoIndex + 1}`}
                aria-current={photoIndex === index ? "true" : undefined}
              >
                <img src={thumbSrc} alt="" width={400} height={400} loading="lazy" decoding="async" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
