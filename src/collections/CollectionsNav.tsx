"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { collectionHref, collectionOptionImage } from "./collections";
import { useCatalog } from "@/products/CatalogProvider";
import styles from "./CollectionsNav.module.css";

/** Header Collections dropdown. Options are the published collections baked into the static export. */
export function CollectionsNav({
  place,
  onNavigate,
}: {
  place: "header" | "drawer";
  onNavigate?: () => void;
}) {
  const { collections, products } = useCatalog();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={styles.wrap} data-place={place} data-open={open ? "true" : undefined}>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        onClick={() => setOpen((current) => !current)}
      >
        Collections
      </button>
      {open ? (
        <ul id={menuId} className={styles.menu} role="menu">
          {collections.map((item) => {
            const image = collectionOptionImage(item, products);
            return (
              <li key={item.pageSlug} role="none">
                <Link
                  href={collectionHref(item.pageSlug)}
                  className={styles.option}
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onNavigate?.();
                  }}
                >
                  <span className={styles.photo}>
                    {image ? <img src={image} alt="" width={48} height={48} /> : null}
                  </span>
                  <span className={styles.name}>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
