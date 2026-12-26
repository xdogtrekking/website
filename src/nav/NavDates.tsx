"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { useCart } from "@/cart/CartProvider";
import { ordinalRentalDate, useRentalDates } from "@/cart/RentalDatesProvider";
import { rentalDayAllowed, rentalDays, rentalWithinLimit } from "@/cart/rentalPrice";
import { Icon } from "@/components/Icon";
import { handoverLegLabels } from "@/lib/bookings";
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

/** The only date control. Draft taps stay in the panel until confirm writes the shared dates. A second tap on the selected start clears the draft. Same-day pickup needs the Pickup field, then that same date. Cart uses two date boxes that open this same panel. */
export function NavDates({ place = "header" }: { place?: "header" | "page" | "cart" }) {
  const dates = useRentalDates();
  const cart = useCart();
  const legs = handoverLegLabels(cart.handover);
  const [open, setOpen] = useState(false);
  const [draftStart, setDraftStart] = useState("");
  const [draftEnd, setDraftEnd] = useState("");
  const [picking, setPicking] = useState<"delivery" | "pickup">("delivery");
  const [sameDayArmed, setSameDayArmed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const panelId = useId();
  const titleId = useId();
  const delivery = dates.start ? shortDate(dates.start) : "Select";
  const pickup = dates.end ? shortDate(dates.end) : "Select";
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

  function openPanel(which: "delivery" | "pickup" = "delivery") {
    setDraftStart(dates.start);
    setDraftEnd(dates.end);
    setPicking(which === "pickup" && dates.start ? "pickup" : dates.start && !dates.end ? "pickup" : "delivery");
    setSameDayArmed(which === "pickup" && Boolean(dates.start));
    setOpen(true);
  }

  function clearDraft() {
    setDraftStart("");
    setDraftEnd("");
    setPicking("delivery");
    setSameDayArmed(false);
  }

  function pickDay(day: string) {
    // A second tap on the selected start clears the draft, unless Pickup is armed for a same-day rental.
    if (draftStart && day === draftStart && !sameDayArmed) {
      clearDraft();
      return;
    }
    if (!draftStart || picking === "delivery" || (draftEnd && !sameDayArmed)) {
      setDraftStart(day);
      setDraftEnd("");
      setPicking("pickup");
      setSameDayArmed(false);
      return;
    }
    if (day === draftStart) {
      setDraftEnd(day);
      setSameDayArmed(false);
      return;
    }
    if (!rentalDayAllowed(draftStart, day)) return;
    const next = orderedRange(draftStart, day);
    setDraftStart(next.start);
    setDraftEnd(next.end);
    setPicking("pickup");
    setSameDayArmed(false);
  }

  function confirm() {
    if (!draftStart || !draftEnd || !draftDays || !rentalWithinLimit(draftStart, draftEnd)) return;
    dates.chooseDates({
      start: draftStart,
      end: draftEnd,
      startTime: dates.startTime,
      endTime: dates.endTime,
    });
    setOpen(false);
  }

  function clearRange() {
    clearDraft();
    dates.chooseDates({ start: "", end: "", startTime: "", endTime: "" });
  }

  const hint = !draftStart
    ? `Tap your ${legs.start.toLowerCase()} date.`
    : !draftEnd
      ? `Tap your ${legs.end.toLowerCase()} date.`
      : `${dayCountLabel(draftDays)} rental.`;

  const confirmLabel = !draftStart
    ? `Select ${legs.start.toLowerCase()} date`
    : !draftEnd
      ? `Select ${legs.end.toLowerCase()} date`
      : dayCountLabel(draftDays);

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
            onClick={() => {
              setPicking("delivery");
              setSameDayArmed(false);
            }}
          >
            <span className={styles.cardLabel}>{legs.startDate}</span>
            <span className={styles.cardValue}>{shortDate(draftStart)}</span>
          </button>
          <span className={styles.rangeArrow} aria-hidden>
            <Icon name="chevron-right" size={18} />
          </span>
          <button
            type="button"
            className={styles.card}
            data-active={picking === "pickup" ? "true" : "false"}
            onClick={() => {
              if (!draftStart) return;
              setPicking("pickup");
              setSameDayArmed(true);
            }}
          >
            <span className={styles.cardLabel}>{legs.endDate}</span>
            <span className={styles.cardValue}>{shortDate(draftEnd)}</span>
          </button>
        </div>
        <p className={styles.hint}>{hint}</p>
        <RentalCalendar
          start={draftStart}
          end={draftEnd}
          limitFrom={draftStart && !draftEnd ? draftStart : ""}
          onPick={pickDay}
        />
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
      {place === "cart" ? (
        <div className={styles.dateCard}>
          <button
            type="button"
            className={styles.datePoint}
            aria-expanded={open}
            aria-controls={panelId}
            aria-haspopup="dialog"
            onClick={() => openPanel("delivery")}
          >
            <span className={styles.dateLabel}>{legs.start}</span>
            <span className={styles.dateValue} data-rental-date="delivery" suppressHydrationWarning>
              {ordinalRentalDate(dates.start)}
            </span>
          </button>
          <span className={styles.dateJoin} aria-hidden="true">
            →
          </span>
          <button
            type="button"
            className={styles.datePoint}
            aria-expanded={open}
            aria-controls={panelId}
            aria-haspopup="dialog"
            onClick={() => openPanel("pickup")}
          >
            <span className={styles.dateLabel}>{legs.end}</span>
            <span className={styles.dateValue} data-rental-date="pickup" suppressHydrationWarning>
              {ordinalRentalDate(dates.end)}
            </span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={styles.trigger}
          aria-expanded={open}
          aria-controls={panelId}
          aria-haspopup="dialog"
          onClick={() => openPanel()}
        >
          <span className={styles.slot}>
            <span className={styles.slotLabel}>{legs.startDate}</span>
            <span className={styles.slotValue} data-rental-date="delivery" suppressHydrationWarning>
              {dates.start ? shortDate(dates.start) : delivery}
            </span>
          </span>
          <span className={styles.rangeArrow} aria-hidden>
            <Icon name="chevron-right" size={18} />
          </span>
          <span className={styles.slot}>
            <span className={styles.slotLabel}>{legs.endDate}</span>
            <span className={styles.slotValue} data-rental-date="pickup" suppressHydrationWarning>
              {dates.end ? shortDate(dates.end) : pickup}
            </span>
          </span>
          <span className={styles.badge}>
            {days ? (
              <span aria-hidden suppressHydrationWarning>
                {days}
              </span>
            ) : (
              <Icon name="edit" size={18} />
            )}
            <span className={styles.sr}>{days ? dayCountLabel(days) : "Edit"}</span>
          </span>
        </button>
      )}
      {mounted && panel ? createPortal(panel, document.body) : null}
    </div>
  );
}
