"use client";

import { useState } from "react";
import styles from "./DateRange.module.css";

type Props = {
  start: string;
  end: string;
  onChange: (next: { start: string; end: string }) => void;
  legend?: string;
  startLabel?: string;
  endLabel?: string;
};

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isoFromParts(year: number, month: number, day: number): string {
  const monthText = String(month + 1).padStart(2, "0");
  const dayText = String(day).padStart(2, "0");
  return `${year}-${monthText}-${dayText}`;
}

function todayIso(): string {
  const now = new Date();
  return isoFromParts(now.getFullYear(), now.getMonth(), now.getDate());
}

function monthLabel(year: number, month: number): string {
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(year, month, 1));
}

function displayDate(value: string): string {
  if (!value) return "Not chosen";
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(year, month - 1, day),
  );
}

function weeks(year: number, month: number): (string | null)[][] {
  const first = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let index = 0; index < first; index += 1) cells.push(null);
  for (let day = 1; day <= count; day += 1) cells.push(isoFromParts(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  const rows: (string | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) rows.push(cells.slice(index, index + 7));
  return rows;
}

export function DateRange({
  start,
  end,
  onChange,
  legend = "Rental dates",
  startLabel = "Start",
  endLabel = "End",
}: Props) {
  const today = todayIso();
  const initial = start ? start.split("-").map(Number) : today.split("-").map(Number);
  const [cursor, setCursor] = useState({ year: initial[0], month: initial[1] - 1 });
  const todayParts = today.split("-").map(Number);
  const earliest = { year: todayParts[0], month: todayParts[1] - 1 };
  const latest = new Date(todayParts[0], todayParts[1] - 1 + 18, 1);
  const atStart = cursor.year === earliest.year && cursor.month === earliest.month;
  const atEnd = cursor.year === latest.getFullYear() && cursor.month === latest.getMonth();

  function pick(day: string) {
    if (day < today) return;
    // A finished range, or no start yet: this click is the new start.
    if (!start || end) {
      onChange({ start: day, end: "" });
      return;
    }
    // Start is chosen and the end is still open. An earlier day resets the start.
    if (day <= start) {
      onChange({ start: day, end: "" });
      return;
    }
    onChange({ start, end: day });
  }

  function shift(delta: number) {
    const next = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
  }

  return (
    <fieldset className={styles.range}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.monthBar}>
        <button type="button" className={styles.shift} onClick={() => shift(-1)} disabled={atStart}>
          Previous
        </button>
        <span className={styles.month}>{monthLabel(cursor.year, cursor.month)}</span>
        <button type="button" className={styles.shift} onClick={() => shift(1)} disabled={atEnd}>
          Next
        </button>
      </div>
      <div className={styles.weekdays} aria-hidden>
        {weekdayLabels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className={styles.grid}>
        {weeks(cursor.year, cursor.month).map((row) =>
          row.map((day, index) => {
            if (!day) return <span key={`empty-${cursor.year}-${cursor.month}-${index}`} />;
            const edge = day === start || day === end;
            const between = Boolean(start && end && day > start && day < end);
            const past = day < today;
            const range = start && end && day === start ? "start" : start && end && day === end ? "end" : between ? "between" : "none";
            return (
              <button
                key={day}
                type="button"
                className={styles.day}
                disabled={past}
                data-edge={edge ? "true" : "false"}
                data-between={between ? "true" : "false"}
                data-range={range}
                aria-pressed={edge}
                aria-label={displayDate(day)}
                onClick={() => pick(day)}
              >
                <span className={styles.mark}>{Number(day.slice(8))}</span>
              </button>
            );
          }),
        )}
      </div>
      <p className={styles.summary}>
        {startLabel} {displayDate(start)}. {endLabel} {displayDate(end)}.
      </p>
    </fieldset>
  );
}
