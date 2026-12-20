"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { displayRentalDate, useRentalDates } from "@/cart/RentalDatesProvider";
import { rentalDays } from "@/cart/rentalPrice";
import { Icon } from "@/components/Icon";
import { RentalCalendar } from "./RentalCalendar";
import styles from "./NavDates.module.css";

function shortDate(value: string): string {
  if (!value) return "Select";
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(
    new Date(year, month - 1, day),
  );
}

function dayCountLabel(days: number | null): string {
  if (!days) return "";
  return days === 1 ? "1 day" : `${days} days`;
}

function orderedRange(first: string, second: string): { start: string; end: string } {
  return first <= second ? { start: first, end: second } : { start: second, end: first };
}

/** The only date control. Draft taps stay in the panel until confirm writes the shared dates. Range taps follow start, end, swap, and same-day selection. */
export function NavDates({ place = "header" }: { place?: "header" | "page" }) {
  const dates = useRentalDates();
  const [open, setOpen] = useState(false);
  const [draftStart, setDraftStart] = useState("");
  const [draftEnd, setDraftEnd] = useState("");
  const [picking, setPicking] = useState<"delivery" | "pickup">("delivery");
  const [mounted, setMounted] = useState(false);
  const panelId = useId();
  const titleId = useId();
  const delivery = dates.start ? displayRentalDate(dates.start) : "Select";
  const pickup = dates.end ? displayRentalDate(dates.end) : "Select";
  const days = dates.days;
  const draftDays = rentalDays(draftStart, draftEnd);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  function openPanel() {
    setDraftStart(dates.start);
    setDraftEnd(dates.end);
    setPicking(dates.start && !dates.end ? "pickup" : "delivery");
    setOpen(true);
  }

  function pickDay(day: string) {
    if (!draftStart || (picking === "delivery" && !draftEnd)) {
      setDraftStart(day);
      setDraftEnd("");
      setPicking("pickup");
      return;
    }
    if (picking === "delivery" && draftEnd) {
      const next = orderedRange(day, draftEnd);
      setDraftStart(next.start);
      setDraftEnd(next.end);
      return;
    }
    const next = orderedRange(draftStart, day);
    setDraftStart(next.start);
    setDraftEnd(next.end);
  }

  function confirm() {
    if (!draftStart || !draftEnd || !draftDays) return;
    dates.chooseDates({ start: draftStart, end: draftEnd });
    setOpen(false);
  }

  function clearRange() {
    setDraftStart("");
    setDraftEnd("");
    setPicking("delivery");
    dates.chooseDates({ start: "", end: "" });
  }

  const hint = !draftStart
    ? "Tap your delivery date."
    : !draftEnd
      ? "Tap your pickup date."
      : `${dayCountLabel(draftDays)} rental.`;

  const confirmLabel = !draftStart
    ? "Select delivery date"
    : !draftEnd
      ? "Select pickup date"
      : `Show prices for ${dayCountLabel(draftDays)}`;

  const panel = open ? (
    <div className={styles.layer}>
      <button type="button" className={styles.scrim} aria-label="Dismiss dates" onClick={() => setOpen(false)} />
      <div id={panelId} className={styles.panel} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className={styles.handle} aria-hidden />
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            Select rental dates
          </h2>
          <button type="button" className={styles.close} aria-label="Close" onClick={() => setOpen(false)}>
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className={styles.cards}>
          <button
            type="button"
            className={styles.card}
            data-active={picking === "delivery" ? "true" : "false"}
            onClick={() => setPicking("delivery")}
          >
            <span className={styles.cardLabel}>Delivery date</span>
            <span className={styles.cardValue}>{shortDate(draftStart)}</span>
          </button>
          <button
            type="button"
            className={styles.card}
            data-active={picking === "pickup" ? "true" : "false"}
            onClick={() => {
              if (draftStart) setPicking("pickup");
            }}
          >
            <span className={styles.cardLabel}>Pickup date</span>
            <span className={styles.cardValue}>{shortDate(draftEnd)}</span>
          </button>
        </div>
        <p className={styles.hint}>{hint}</p>
        <RentalCalendar start={draftStart} end={draftEnd} onPick={pickDay} />
        <div className={styles.confirmBar}>
          <button
            type="button"
            className={styles.clear}
            disabled={!draftStart && !draftEnd && !dates.start && !dates.end}
            onClick={clearRange}
          >
            Clear
          </button>
          <button type="button" className={styles.confirm} disabled={!draftDays} onClick={confirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div className={styles.root} data-place={place}>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        onClick={openPanel}
      >
        <span className={styles.slot}>
          <span className={styles.slotLabel}>Delivery date</span>
          <span className={styles.slotValue}>{dates.start ? shortDate(dates.start) : delivery}</span>
        </span>
        <span className={styles.slot}>
          <span className={styles.slotLabel}>Pickup date</span>
          <span className={styles.slotValue}>{dates.end ? shortDate(dates.end) : pickup}</span>
        </span>
        {days ? <span className={styles.days}>{dayCountLabel(days)}</span> : null}
        <span className={styles.edit}>
          {dates.start && dates.end ? (
            <>
              <Icon name="edit" size={18} />
              <span className={styles.sr}>Edit</span>
            </>
          ) : (
            "Select"
          )}
        </span>
      </button>
      {mounted && panel ? createPortal(panel, document.body) : null}
    </div>
  );
}
