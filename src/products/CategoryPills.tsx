import Link from "next/link";
import { categories as sampleCategories, type Category } from "@/config/catalog";
import { categoryHref } from "./paths";
import { CategoryIcon, categoryIconName } from "./CategoryIcon";
import styles from "./CategoryPills.module.css";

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
                <CategoryIcon name={categoryIconName(category.icon)} />
              </span>
              <span className={styles.label}>{category.name}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
