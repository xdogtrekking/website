"use client";

import { useState } from "react";
import type { ProductPhoto } from "@/config/catalog";
import styles from "@/app/listing.module.css";

/** Collection and combo photos. Main frame uses url; thumbs use listingUrl when stored. */
export function CatalogueMedia({ name, photos }: { name: string; photos: ProductPhoto[] }) {
  const urls = photos.map((photo) => photo.url).filter((url) => url.length > 0);
  const [index, setIndex] = useState(0);
  const current = urls[index] ?? urls[0];
  if (!current) return null;

  return (
    <div className={styles.stack}>
      <div className={styles.frame}>
        <img src={current} alt={name} fetchPriority="high" decoding="async" />
      </div>
      {photos.length > 1 ? (
        <div className={styles.thumbs}>
          {photos.map((photo, photoIndex) => {
            const thumbSrc = photo.listingUrl || photo.url;
            if (!thumbSrc) return null;
            return (
              <button
                key={`${photo.url}-${photoIndex}`}
                type="button"
                className={styles.thumb}
                data-selected={photoIndex === index ? "true" : "false"}
                onClick={() => setIndex(photoIndex)}
                aria-label={`${name} photo ${photoIndex + 1}`}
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
