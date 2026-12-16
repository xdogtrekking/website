"use client";

import { FormEvent, useState } from "react";
import { destinations } from "@/config/catalog";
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
    <form className={styles.wrap} onSubmit={onSubmit} role="search">
      <div className={styles.bar}>
        <label className={styles.field}>
          <span className={styles.label}>Where</span>
          <input
            className={styles.input}
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={destinations[0]}
            autoComplete="off"
          />
        </label>
        <button type="submit" className={styles.cta}>
          Search
        </button>
      </div>
    </form>
  );
}
