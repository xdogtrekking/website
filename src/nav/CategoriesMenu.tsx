"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { CategoryIcon, categoryIconName } from "@/products/CategoryIcon";
import { categoryHref } from "@/products/paths";
import { useCatalog } from "@/products/CatalogProvider";
import styles from "./CategoriesMenu.module.css";

/** Desktop header list of the categories already loaded for the storefront. */
export function CategoriesMenu() {
  const { categories } = useCatalog();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
      >
        Categories
        <span className={styles.chevron} aria-hidden>
          <CategoryIcon name="chevron-down" />
        </span>
      </button>
      {open ? (
        <ul id={menuId} className={styles.menu}>
          {categories.map((category) => (
            <li key={category.id}>
              <Link href={categoryHref(category.slug)} className={styles.item} onClick={() => setOpen(false)}>
                <span className={styles.icon} aria-hidden>
                  <CategoryIcon name={categoryIconName(category.icon)} />
                </span>
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
