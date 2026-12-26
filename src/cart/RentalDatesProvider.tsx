"use client";

import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { isOfficeHourTime, officeHourRangeOk } from "./officeHours";
import { rentalDays, rentalWithinLimit, todayIso } from "./rentalPrice";

export const RENTAL_DATES_STORAGE_KEY = "xdog.rentalDates";

export type RentalDates = {
  start: string;
  end: string;
  startTime: string;
  endTime: string;
};

type RentalDatesApi = RentalDates & {
  days: number | null;
  /** Customer changed the dates. This is the only path that writes local storage. */
  chooseDates: (next: RentalDates) => void;
  /** Customer changed the IST clocks. Dates stay as they are. */
  chooseTimes: (next: { startTime: string; endTime: string }) => void;
};

const RentalDatesContext = createContext<RentalDatesApi | null>(null);

function isoDate(value: unknown): string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

function officeTime(value: unknown): string {
  return typeof value === "string" && isOfficeHourTime(value) ? value : "";
}

function clearStoredDates() {
  localStorage.removeItem(RENTAL_DATES_STORAGE_KEY);
}

const EMPTY_DATES: RentalDates = { start: "", end: "", startTime: "", endTime: "" };

export function readStoredDates(): RentalDates {
  if (typeof window === "undefined") return EMPTY_DATES;
  try {
    const raw = localStorage.getItem(RENTAL_DATES_STORAGE_KEY);
    if (!raw) return EMPTY_DATES;
    const parsed = JSON.parse(raw) as { start?: unknown; end?: unknown; startTime?: unknown; endTime?: unknown };
    const start = isoDate(parsed.start);
    const end = isoDate(parsed.end);
    const startTime = officeTime(parsed.startTime);
    const endTime = officeTime(parsed.endTime);
    // A delivery day before today is stale. Drop both dates and treat the choice as fresh.
    if (start && start < todayIso()) {
      clearStoredDates();
      return EMPTY_DATES;
    }
    if (start && end && !rentalWithinLimit(start, end)) {
      clearStoredDates();
      return EMPTY_DATES;
    }
    if (startTime && endTime && !officeHourRangeOk(start, startTime, end, endTime)) {
      return { start, end, startTime: "", endTime: "" };
    }
    return { start, end, startTime, endTime };
  } catch {
    clearStoredDates();
    return EMPTY_DATES;
  }
}

function writeStoredDates(next: RentalDates) {
  localStorage.setItem(
    RENTAL_DATES_STORAGE_KEY,
    JSON.stringify({ start: next.start, end: next.end, startTime: next.startTime, endTime: next.endTime }),
  );
}

/** Runs after the date slots exist so a refresh paints stored dates before React hydrates. */
export const RENTAL_DATES_SCRIPT = `(function(){try{var raw=localStorage.getItem(${JSON.stringify(RENTAL_DATES_STORAGE_KEY)});if(!raw)return;var parsed=JSON.parse(raw);var start=typeof parsed.start==="string"&&/^\\d{4}-\\d{2}-\\d{2}$/.test(parsed.start)?parsed.start:"";var end=typeof parsed.end==="string"&&/^\\d{4}-\\d{2}-\\d{2}$/.test(parsed.end)?parsed.end:"";if(!start&&!end)return;var fmt=new Intl.DateTimeFormat("en-IN",{weekday:"short",day:"numeric",month:"short"});function label(v){if(!v)return"Select";var p=v.split("-").map(Number);return fmt.format(new Date(p[0],p[1]-1,p[2]));}document.querySelectorAll('[data-rental-date="delivery"]').forEach(function(el){el.textContent=label(start);});document.querySelectorAll('[data-rental-date="pickup"]').forEach(function(el){el.textContent=label(end);});}catch(e){}})();`;

/** Shared delivery and pickup dates and IST clocks. Pricing reads the dates; local storage is written from chooseDates and chooseTimes. */
export function RentalDatesProvider({ children }: { children: ReactNode }) {
  const [dates, setDates] = useState<RentalDates>(EMPTY_DATES);

  useLayoutEffect(() => {
    setDates(readStoredDates());
  }, []);

  function chooseDates(next: RentalDates) {
    const chosen: RentalDates = {
      start: isoDate(next.start),
      end: isoDate(next.end),
      startTime: officeTime(next.startTime),
      endTime: officeTime(next.endTime),
    };
    if (chosen.start && chosen.end && !rentalWithinLimit(chosen.start, chosen.end)) return;
    if (chosen.startTime && chosen.endTime && !officeHourRangeOk(chosen.start, chosen.startTime, chosen.end, chosen.endTime)) {
      chosen.startTime = "";
      chosen.endTime = "";
    }
    setDates(chosen);
    writeStoredDates(chosen);
  }

  function chooseTimes(next: { startTime: string; endTime: string }) {
    const chosen = { ...dates, startTime: officeTime(next.startTime), endTime: officeTime(next.endTime) };
    setDates(chosen);
    writeStoredDates(chosen);
  }

  return (
    <RentalDatesContext.Provider
      value={{
        start: dates.start,
        end: dates.end,
        startTime: dates.startTime,
        endTime: dates.endTime,
        days: rentalDays(dates.start, dates.end),
        chooseDates,
        chooseTimes,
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
