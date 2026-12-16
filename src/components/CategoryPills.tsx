import Link from "next/link";
import { categories } from "@/config/catalog";
import styles from "./CategoryPills.module.css";

const paths: Record<string, string> = {
  backpacks: "M9 8h10v12H9z M12 8V6h4v2",
  tents: "M6 18 L14 6 L22 18 Z",
  sleeping: "M5 16c3-4 15-4 18 0",
  footwear: "M6 15h10l4 3H6z",
  jackets: "M9 7h10l2 12H7z",
  poles: "M11 6v16M17 6v16",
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
              <Icon name={category.id} />
            </span>
            {category.name}
          </Link>
        ))}
      </div>
    </section>
  );
}

function Icon({ name }: { name: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 28 28" fill="none" aria-hidden>
      <path
        d={paths[name] ?? "M8 20h12"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
