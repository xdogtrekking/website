"use client";

import { useEffect, useRef, useState } from "react";
import type { Category, GearTag, Product } from "@/config/catalog";
import { ProductGrid } from "@/products/ProductCard";
import { Shimmer } from "@/components/Shimmer";
import styles from "./HomeAllGearGrid.module.css";

/** Landing All gear only. Tagged home rows do not use this. UNVERIFIED page size, proposed, pending Avinash's confirmation. */
export const ALL_GEAR_PAGE_SIZE = 25;

export function HomeAllGearGrid({
  products,
  categories,
  tags,
}: {
  products: Product[];
  categories: Category[];
  tags: GearTag[];
}) {
  const [shown, setShown] = useState(() => Math.min(ALL_GEAR_PAGE_SIZE, products.length));
  const sentinel = useRef<HTMLDivElement>(null);
  const more = shown < products.length;

  useEffect(() => {
    setShown(Math.min(ALL_GEAR_PAGE_SIZE, products.length));
  }, [products]);

  useEffect(() => {
    if (!more) return;
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setShown((current) => Math.min(current + ALL_GEAR_PAGE_SIZE, products.length));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [more, products.length, shown]);

  return (
    <div aria-busy={more}>
      <ProductGrid products={products.slice(0, shown)} categories={categories} tags={tags} flat scroll={false} catalogView />
      {more ? (
        <div ref={sentinel} className={styles.sentinel} aria-hidden="true">
          <Shimmer className={styles.hold} />
        </div>
      ) : null}
    </div>
  );
}
