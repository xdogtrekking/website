"use client";

import type { DayPrice } from "@/config/catalog";
import { offeredDayPrices, payableAmount, rupees } from "./rentalPrice";
import styles from "./DayPriceOptions.module.css";

/** Stored rental lengths and payable prices. The customer picks one row before quantity and add to cart. */
export function DayPriceOptions({
  dayPrices,
  selectedDays,
  onSelect,
}: {
  dayPrices: DayPrice[] | undefined;
  selectedDays: number | null;
  onSelect: (days: number) => void;
}) {
  const rows = offeredDayPrices(dayPrices);
  if (rows.length === 0) return null;

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>Rental length</legend>
      <div className={styles.list}>
        {rows.map((row) => {
          const selected = selectedDays === row.days;
          return (
            <label key={row.days} className={selected ? `${styles.option} ${styles.selected}` : styles.option}>
              <span className={styles.choice}>
                <input
                  type="radio"
                  name="rental-length"
                  value={row.days}
                  checked={selected}
                  onChange={() => onSelect(row.days)}
                  required
                />
                <span>{row.days === 1 ? "1 day" : `${row.days} days`}</span>
              </span>
              <span>{rupees(payableAmount(row))}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
