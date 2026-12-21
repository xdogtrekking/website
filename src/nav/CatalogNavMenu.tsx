"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import styles from "./CatalogNavMenu.module.css";

export type CatalogNavItem = {
  key: string;
  href: string;
  name: string;
  image?: string;
};

/** Header or drawer dropdown of baked catalogue rows, each with a 48px listing thumb. */
export function CatalogNavMenu({
  label,
  place,
  items,
  onNavigate,
}: {
  label: string;
  place: "header" | "drawer";
  items: CatalogNavItem[];
  onNavigate?: () => void;
}) {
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
        {label}
      </button>
      {open ? (
        <ul id={menuId} className={styles.menu} role="menu">
          {items.map((item) => (
            <li key={item.key} role="none">
              <Link
                href={item.href}
                className={styles.option}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onNavigate?.();
                }}
              >
                <span className={styles.photo}>
                  {item.image ? <img src={item.image} alt="" width={48} height={48} /> : null}
                </span>
                <span className={styles.name}>{item.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
