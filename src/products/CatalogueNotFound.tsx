import { Icon } from "@/components/Icon";
import styles from "@/app/listing.module.css";

export type CatalogueKind = "product" | "category" | "tag" | "combo" | "collection";

const copy: Record<CatalogueKind, string> = {
  product: "product not found",
  category: "category not found",
  tag: "tag not found",
  combo: "combo not found",
  collection: "collection not found",
};

/** Shown when a public slug lookup finds no published catalogue record. */
export function CatalogueNotFound({ kind }: { kind: CatalogueKind }) {
  return (
    <div className={`container ${styles.page}`}>
      <p className={styles.lead} aria-hidden>
        <Icon name="search" size={48} />
      </p>
      <h1 className={styles.title}>{copy[kind]}</h1>
    </div>
  );
}

export function catalogueNotFoundTitle(kind: CatalogueKind): string {
  return copy[kind];
}
