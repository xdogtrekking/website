import Link from "next/link";
import { categories as sampleCategories, type Category } from "@/config/catalog";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { glyphs } from "@/components/icons";
import { categoryHref } from "./paths";
import styles from "./CategoryPills.module.css";

const icons: Record<string, IconName> = {
  backpacks: "backpack",
  tents: "tent",
  sleeping: "sleeping-bag",
  footwear: "boot",
  jackets: "down-jacket",
  poles: "trekking-pole",
};

function isIconName(value: string): value is IconName {
  return value in glyphs;
}

function categoryIconName(category: Category): IconName {
  if (category.icon && isIconName(category.icon)) return category.icon;
  return icons[category.id] ?? "backpack";
}

export function CategoryPills({
  categories = sampleCategories,
  active,
  embedded = false,
}: {
  categories?: Category[];
  active?: string;
  embedded?: boolean;
}) {
  return (
    <section
      className={styles.section}
      id="categories"
      aria-labelledby="categories-title"
      data-embedded={embedded ? "true" : undefined}
    >
      <h2 id="categories-title" className={styles.title}>
        Browse gear
      </h2>
      <div className={styles.row}>
        {categories.map((category) => {
          const current = active === category.slug;
          const hex = category.icon?.startsWith("#") ? category.icon : undefined;
          return (
            <Link
              key={category.id}
              href={categoryHref(category.slug)}
              className={styles.pill}
              aria-current={current ? "page" : undefined}
            >
              <span className={styles.icon} aria-hidden style={hex ? { background: hex } : undefined}>
                <Icon name={categoryIconName(category)} />
              </span>
              <span className={styles.label}>{category.name}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
