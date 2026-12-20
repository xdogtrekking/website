"use client";

import { DateRange } from "./DateRange";
import { useRentalDates } from "./RentalDatesProvider";
import styles from "./LandingDates.module.css";

/** Delivery and pickup dates beside the landing search. A change stores the shared rental dates. */
export function LandingDates() {
  const dates = useRentalDates();
  return (
    <div className={styles.wrap}>
      <DateRange
        start={dates.start}
        end={dates.end}
        legend="Delivery and pickup"
        startLabel="Delivery"
        endLabel="Pickup"
        onChange={dates.chooseDates}
      />
    </div>
  );
}
