import Link from "next/link";
import { categories } from "@/config/catalog";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import styles from "./CategoryPills.module.css";

const icons: Record<string, IconName> = {
  backpacks: "backpack",
  tents: "tent",
  sleeping: "sleeping-bag",
  footwear: "boot",
  jackets: "down-jacket",
  poles: "trekking-pole",
};

export function CategoryPills({ active, embedded = false }: { active?: string; embedded?: boolean }) {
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
          return (
            <Link
              key={category.id}
              href={`/category/${category.slug}/`}
              className={styles.pill}
              aria-current={current ? "page" : undefined}
            >
              <span className={styles.icon} aria-hidden>
                <Icon name={icons[category.id] ?? "backpack"} />
              </span>
              <span className={styles.label}>{category.name}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
