"use client";

import { FormEvent, useState } from "react";
import { destinations } from "@/config/catalog";
import styles from "./SearchBar.module.css";

export function SearchBar() {
  const [query, setQuery] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (start) params.set("from", start);
    if (end) params.set("to", end);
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
        <label className={styles.field}>
          <span className={styles.label}>Start</span>
          <input className={styles.input} type="date" name="from" value={start} onChange={(event) => setStart(event.target.value)} />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>End</span>
          <input className={styles.input} type="date" name="to" value={end} onChange={(event) => setEnd(event.target.value)} />
        </label>
        <button type="submit" className={styles.cta}>
          Search
        </button>
      </div>
    </form>
  );
}
