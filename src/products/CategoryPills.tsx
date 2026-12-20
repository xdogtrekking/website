import Link from "next/link";
import { categories as sampleCategories, type Category } from "@/config/catalog";
import { categoryHref } from "./paths";
import { CategoryIcon, categoryIconName } from "./CategoryIcon";
import styles from "./CategoryPills.module.css";

export function CategoryPills({
  categories = sampleCategories,
  active,
  embedded = false,
  title = "Browse gear",
  layout = "pills",
}: {
  categories?: Category[];
  active?: string;
  embedded?: boolean;
  title?: string;
  layout?: "pills" | "stories";
}) {
  const stories = layout === "stories";
  return (
    <section
      className={styles.section}
      id="categories"
      aria-labelledby="categories-title"
      data-embedded={embedded ? "true" : undefined}
      data-layout={stories ? "stories" : undefined}
    >
      <h2 id="categories-title" className={styles.title}>
        {title}
      </h2>
      <div className={stories ? styles.stories : styles.row}>
        {categories.map((category) => {
          const current = active === category.slug;
          const hex = !stories && category.icon?.startsWith("#") ? category.icon : undefined;
          return (
            <Link
              key={category.id}
              href={categoryHref(category.slug)}
              className={stories ? styles.story : styles.pill}
              aria-current={current ? "page" : undefined}
            >
              {stories ? (
                <span className={styles.ring} aria-hidden>
                  <span className={styles.circle}>
                    <CategoryIcon name={categoryIconName(category.icon)} />
                  </span>
                </span>
              ) : (
                <span className={styles.icon} aria-hidden style={hex ? { background: hex } : undefined}>
                  <CategoryIcon name={categoryIconName(category.icon)} />
                </span>
              )}
              <span className={styles.label}>{category.name}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
