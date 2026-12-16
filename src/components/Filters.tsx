"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { destinations } from "@/config/catalog";
import styles from "./Filters.module.css";

type Props = {
  activeDestination?: string;
};

export function Filters({ activeDestination }: Props) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState(activeDestination ?? "");
  const router = useRouter();

  function apply() {
    const params = new URLSearchParams();
    if (picked) params.set("q", picked);
    const search = params.toString();
    router.push(search ? `/search/?${search}` : "/search/");
    setOpen(false);
  }

  return (
    <>
      <div className={styles.bar} aria-label="Quick filters">
        <button type="button" className={styles.trigger} onClick={() => setOpen(true)}>
          Filters
        </button>
        {destinations.map((name) => (
          <button
            key={name}
            type="button"
            className={styles.chip}
            data-active={picked === name}
            onClick={() => setPicked(picked === name ? "" : name)}
          >
            {name}
          </button>
        ))}
      </div>
      {open ? (
        <>
          <button type="button" className={styles.backdrop} aria-label="Close filters" onClick={() => setOpen(false)} />
          <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="filters-title">
            <div className={styles.handle} aria-hidden />
            <div className={styles.sheetHead}>
              <h2 id="filters-title">Filters</h2>
              <button type="button" className={styles.chip} onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
            <div className={styles.options}>
              {destinations.map((name) => (
                <button
                  key={name}
                  type="button"
                  className={styles.chip}
                  data-active={picked === name}
                  onClick={() => setPicked(picked === name ? "" : name)}
                >
                  {name}
                </button>
              ))}
            </div>
            <button type="button" className={styles.apply} onClick={apply}>
              Show gear
            </button>
          </div>
        </>
      ) : null}
    </>
  );
}
