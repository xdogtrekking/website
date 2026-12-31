"use client";

import { useState } from "react";
import type { GearTag, Product } from "@/config/catalog";
import { Icon } from "@/components/Icon";
import { pdpImageUrls } from "./productImages";
import { GearPhoto } from "./GearPhoto";
import { ProductTagMarks } from "./ProductTagMarks";
import styles from "@/app/listing.module.css";

const ARROW_SIZE = 18;

/** PDP media. Main frame and opened file use the full-size url. The frame stays on this page. */
export function ProductMedia({ product, tags }: { product: Product; tags: GearTag[] }) {
  const photos = pdpImageUrls(product);
  const [index, setIndex] = useState(0);
  const current = photos[index] ?? photos[0];
  const canCycle = photos.length > 1;

  function step(delta: number) {
    const count = photos.length;
    if (count < 2) return;
    setIndex((currentIndex) => (currentIndex + delta + count) % count);
  }

  if (!current) {
    return (
      <div className={styles.frame}>
        <GearPhoto kind={product.categoryId} label={product.name} />
        <ProductTagMarks product={product} tags={tags} />
      </div>
    );
  }

  const thumbs = product.photos ?? [];

  return (
    <div className={styles.stack}>
      <div className={styles.frame}>
        <img src={current} alt={product.name} fetchPriority="high" decoding="async" />
        <ProductTagMarks product={product} tags={tags} />
        {canCycle ? (
          <>
            <button
              type="button"
              className={`${styles.cycle} ${styles.cyclePrev}`}
              onClick={() => step(-1)}
              aria-label="Previous photo"
            >
              <Icon name="chevron-left" size={ARROW_SIZE} />
            </button>
            <button
              type="button"
              className={`${styles.cycle} ${styles.cycleNext}`}
              onClick={() => step(1)}
              aria-label="Next photo"
            >
              <Icon name="chevron-right" size={ARROW_SIZE} />
            </button>
          </>
        ) : null}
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
