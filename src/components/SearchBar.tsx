"use client";

import { FormEvent, useState } from "react";
import { Icon } from "./Icon";
import styles from "./SearchBar.module.css";

export function SearchBar() {
  const [query, setQuery] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    const search = params.toString();
    window.location.assign(search ? `/search/?${search}` : "/search/");
  }

  return (
    <form className={styles.wrap} onSubmit={onSubmit} role="search" aria-label="Search products">
      <div className={styles.bar}>
        <label className={styles.field}>
          <span className={styles.label}>What</span>
          <input
            className={styles.input}
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Camping Tent"
            autoComplete="off"
          />
        </label>
        <button type="submit" className={styles.cta}>
          <Icon name="search" size={18} />
          Search
        </button>
      </div>
    </form>
  );
}
