"use client";

import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { rentalDays, rentalWithinLimit, todayIso } from "./rentalPrice";

export const RENTAL_DATES_STORAGE_KEY = "xdog.rentalDates";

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
  localStorage.removeItem(RENTAL_DATES_STORAGE_KEY);
}

export function readStoredDates(): RentalDates {
  if (typeof window === "undefined") return { start: "", end: "" };
  try {
    const raw = localStorage.getItem(RENTAL_DATES_STORAGE_KEY);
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
  localStorage.setItem(RENTAL_DATES_STORAGE_KEY, JSON.stringify({ start: next.start, end: next.end }));
}

/** Runs after the date slots exist so a refresh paints stored dates before React hydrates. */
export const RENTAL_DATES_SCRIPT = `(function(){try{var raw=localStorage.getItem(${JSON.stringify(RENTAL_DATES_STORAGE_KEY)});if(!raw)return;var parsed=JSON.parse(raw);var start=typeof parsed.start==="string"&&/^\\d{4}-\\d{2}-\\d{2}$/.test(parsed.start)?parsed.start:"";var end=typeof parsed.end==="string"&&/^\\d{4}-\\d{2}-\\d{2}$/.test(parsed.end)?parsed.end:"";if(!start&&!end)return;var fmt=new Intl.DateTimeFormat("en-IN",{weekday:"short",day:"numeric",month:"short"});function label(v){if(!v)return"Select";var p=v.split("-").map(Number);return fmt.format(new Date(p[0],p[1]-1,p[2]));}document.querySelectorAll('[data-rental-date="delivery"]').forEach(function(el){el.textContent=label(start);});document.querySelectorAll('[data-rental-date="pickup"]').forEach(function(el){el.textContent=label(end);});}catch(e){}})();`;

function visibleDates(dates: RentalDates, hydrated: boolean): RentalDates {
  if (hydrated || typeof window === "undefined") return dates;
  return readStoredDates();
}

/** Shared delivery and pickup dates. Pricing reads this; local storage is written only from chooseDates. */
export function RentalDatesProvider({ children }: { children: ReactNode }) {
  const [dates, setDates] = useState<RentalDates>({ start: "", end: "" });
  const [hydrated, setHydrated] = useState(false);

  useLayoutEffect(() => {
    setDates(readStoredDates());
    setHydrated(true);
  }, []);

  function chooseDates(next: RentalDates) {
    const chosen = { start: isoDate(next.start), end: isoDate(next.end) };
    if (chosen.start && chosen.end && !rentalWithinLimit(chosen.start, chosen.end)) return;
    setDates(chosen);
    writeStoredDates(chosen);
  }

  const shown = visibleDates(dates, hydrated);

  return (
    <RentalDatesContext.Provider
      value={{
        start: shown.start,
        end: shown.end,
        days: rentalDays(shown.start, shown.end),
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
