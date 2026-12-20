import Link from "next/link";
import { categories as sampleCategories, type Category } from "@/config/catalog";
import { categoryHref } from "./paths";
import { CategoryIcon, categoryIconName } from "./CategoryIcon";
import { ScrollActiveCategory } from "./ScrollActiveCategory";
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
      aria-label="Categories"
      data-embedded={embedded ? "true" : undefined}
      data-layout="stories"
    >
      <ScrollActiveCategory />
      <div className={styles.stories} data-category-row>
        {categories.map((category) => {
          const current = active === category.slug;
          return (
            <Link
              key={category.id}
              href={categoryHref(category.slug)}
              className={styles.story}
              aria-current={current ? "page" : undefined}
            >
              <span className={styles.ring} aria-hidden>
                <span className={styles.circle}>
                  <CategoryIcon name={categoryIconName(category.icon)} />
                </span>
              </span>
              <span className={styles.label}>{category.name}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
