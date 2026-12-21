"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { withBasePath } from "@/config/site";
import { Shimmer } from "@/components/Shimmer";
import { useCatalogSearch } from "@/search/CatalogSearchProvider";
import { searchCatalog, searchCatalogInCategory } from "@/search/catalogSearch";
import { SearchPreview } from "@/search/SearchPreview";
import styles from "./SearchBar.module.css";

const phrases = [
  "Camping tent",
  "Trekking shoes",
  "Sleeping bag",
  "Riding jacket",
  "Rain poncho",
  "Rucksack",
  "Headlamp",
  "Winter gloves",
  "GoPro",
  "Trekking poles",
  "Hiking boots",
  "Down jacket",
] as const;

const holdMs = 5000;
const swapMs = 300;

function nextPhrase(current: number) {
  if (phrases.length < 2) return 0;
  let next = current;
  while (next === current) next = Math.floor(Math.random() * phrases.length);
  return next;
}

export function SearchBar({ placeholder, categoryName }: { placeholder?: string; categoryName?: string }) {
  const { rows } = useCatalogSearch();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"in" | "out">("in");
  const showHint = query.length === 0;
  const rotateHints = placeholder == null;

  useEffect(() => {
    if (!rotateHints || !showHint || focused) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let swap = 0;
    const interval = window.setInterval(() => {
      if (reduce) {
        setIndex(nextPhrase);
        return;
      }
      setPhase("out");
      swap = window.setTimeout(() => {
        setIndex(nextPhrase);
        setPhase("in");
      }, swapMs);
    }, holdMs);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(swap);
      setPhase("in");
    };
  }, [rotateHints, showHint, focused]);

  const matched = useMemo(() => {
    if (!rows || !query.trim()) return [];
    const hits = categoryName ? searchCatalogInCategory(rows, categoryName, query) : searchCatalog(rows, query);
    return hits.slice(0, 8);
  }, [rows, query, categoryName]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    const search = params.toString();
    window.location.assign(withBasePath(search ? `/search/?${search}` : "/search/"));
  }

  return (
    <form className={styles.wrap} onSubmit={onSubmit} role="search" aria-label="Search products">
      <div className={styles.bar}>
        <label className={styles.field}>
          <input
            className={styles.input}
            name="q"
            value={query}
            aria-label="Search"
            onChange={(event) => setQuery(event.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoComplete="off"
          />
          {showHint ? (
            <span className={styles.hint} data-phase={rotateHints ? (focused ? "in" : phase) : undefined} aria-hidden>
              {rotateHints ? phrases[index] : placeholder}
            </span>
          ) : null}
        </label>
        <button type="submit" className={styles.cta}>
          <Icon name="search" size={18} />
          Search
        </button>
      </div>
      {query.trim() ? (
        rows == null ? (
          <p className={styles.previewHold} aria-busy="true">
            <Shimmer />
          </p>
        ) : (
          <SearchPreview rows={matched} />
        )
      ) : null}
    </form>
  );
}
