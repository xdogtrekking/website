import { SearchBar } from "./SearchBar";
import styles from "./SearchHero.module.css";

/** Same search slot on the homepage and category pages, so the bar stays put when switching. */
export function SearchHero({ placeholder, categoryName }: { placeholder?: string; categoryName?: string }) {
  return (
    <section className={styles.hero} aria-label="Search">
      <div className={`container ${styles.heroInner}`}>
        <SearchBar placeholder={placeholder} categoryName={categoryName} />
      </div>
    </section>
  );
}
