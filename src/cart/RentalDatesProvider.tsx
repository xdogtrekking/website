"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { rentalDays, rentalWithinLimit, todayIso } from "./rentalPrice";

const STORAGE_KEY = "xdog.rentalDates";

export type RentalDates = {
  start: string;
  end: string;
};

type RentalDatesApi = RentalDates & {
  days: number | null;
  /** Customer changed the dates. This is the only path that writes local storage. */
  chooseDates: (next: RentalDates) => void;
};

const RentalDatesContext = createContext<RentalDatesApi | null>(null);

function isoDate(value: unknown): string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

function clearStoredDates() {
  localStorage.removeItem(STORAGE_KEY);
}

function readStoredDates(): RentalDates {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { start: "", end: "" };
    const parsed = JSON.parse(raw) as { start?: unknown; end?: unknown };
    const start = isoDate(parsed.start);
    const end = isoDate(parsed.end);
    // A delivery day before today is stale. Drop both dates and treat the choice as fresh.
    if (start && start < todayIso()) {
      clearStoredDates();
      return { start: "", end: "" };
    }
    if (start && end && !rentalWithinLimit(start, end)) {
      clearStoredDates();
      return { start: "", end: "" };
    }
    return { start, end };
  } catch {
    clearStoredDates();
    return { start: "", end: "" };
  }
}

function writeStoredDates(next: RentalDates) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ start: next.start, end: next.end }));
}

/** Shared delivery and pickup dates. Pricing reads this; local storage is written only from chooseDates. */
export function RentalDatesProvider({ children }: { children: ReactNode }) {
  const [dates, setDates] = useState<RentalDates>({ start: "", end: "" });

  useEffect(() => {
    setDates(readStoredDates());
  }, []);

  function chooseDates(next: RentalDates) {
    const chosen = { start: isoDate(next.start), end: isoDate(next.end) };
    if (chosen.start && chosen.end && !rentalWithinLimit(chosen.start, chosen.end)) return;
    setDates(chosen);
    writeStoredDates(chosen);
  }

  return (
    <RentalDatesContext.Provider
      value={{
        start: dates.start,
        end: dates.end,
        days: rentalDays(dates.start, dates.end),
        chooseDates,
      }}
    >
      {children}
    </RentalDatesContext.Provider>
  );
}

export function useRentalDates(): RentalDatesApi {
  const value = useContext(RentalDatesContext);
  if (!value) throw new Error("Rental dates are only available inside RentalDatesProvider");
  return value;
}

export function displayRentalDate(value: string): string {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(year, month - 1, day),
  );
}
