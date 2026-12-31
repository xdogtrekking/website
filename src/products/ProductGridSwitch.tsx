"use client";

import { Icon } from "@/components/Icon";
import { useProductGridView } from "./ProductGridViewProvider";
import type { ProductGridView } from "./productGridView";
import styles from "./ProductGridSwitch.module.css";

const OPTIONS: { view: ProductGridView; icon: "view-big" | "view-square" | "view-list"; label: string }[] = [
  { view: "big", icon: "view-big", label: "Large cards" },
  { view: "square", icon: "view-square", label: "Square grid" },
  { view: "list", icon: "view-list", label: "List" },
];

/** Icon-only listing density. Visible label is the accessible name. */
export function ProductGridSwitch() {
  const { view, chooseView } = useProductGridView();
  return (
    <div className={styles.bar} role="group" aria-label="Product layout">
      {OPTIONS.map((option) => (
        <button
          key={option.view}
          type="button"
          className={styles.button}
          aria-label={option.label}
          aria-pressed={view === option.view}
          data-active={view === option.view}
          onClick={() => chooseView(option.view)}
        >
          <Icon name={option.icon} size={18} />
        </button>
      ))}
    </div>
  );
}
