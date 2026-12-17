import Link from "next/link";
import { categories } from "@/config/catalog";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import styles from "./CategoryPills.module.css";

const icons: Record<string, IconName> = {
  backpacks: "backpack",
  tents: "tent",
  sleeping: "sleeping-bag",
  footwear: "boot",
  jackets: "down-jacket",
  poles: "trekking-pole",
};

export function CategoryPills() {
  return (
    <section className={styles.section} id="categories" aria-labelledby="categories-title">
      <h2 id="categories-title" className={styles.title}>
        Browse gear
      </h2>
      <div className={styles.row}>
        {categories.map((category) => (
          <Link key={category.id} href={`/category/${category.slug}/`} className={styles.pill}>
            <span className={styles.icon} aria-hidden>
              <Icon name={icons[category.id] ?? "backpack"} />
            </span>
            {category.name}
          </Link>
        ))}
      </div>
    </section>
  );
}
