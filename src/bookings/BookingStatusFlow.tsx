"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { BOOKING_STATUSES, type BookingOffer, type BookingStatus, type BookingType } from "@/lib/bookings";
import { Icon } from "@/components/Icon";
import {
  BUY_OFFLINE_TRAIL,
  BUY_ONLINE_TRAIL,
  CONFIRMED_CANCEL_TRAIL,
  OFFLINE_TRAIL,
  ONLINE_TRAIL,
  PENDING_CANCEL_TRAIL,
  REQUESTED_CANCEL_TRAIL,
  STATUS_GUIDE,
  STATUS_ICONS,
  asBookingOffer,
  asBookingStatus,
  asBookingType,
} from "./statusFlow";
import styles from "./BookingStatusFlow.module.css";

function BookingStatusIcon({ status, size = 16 }: { status: BookingStatus; size?: number }) {
  return <Icon name={STATUS_ICONS[status]} size={size} />;
}

function CrumbSep() {
  return (
    <span className={styles.crumbSep} aria-hidden="true">
      <Icon name="chevron-right" size={14} />
    </span>
  );
}

function TrailCrumb({
  status,
  selected,
  onSelect,
  separated,
}: {
  status: BookingStatus;
  selected: BookingStatus;
  onSelect: (status: BookingStatus) => void;
  separated: boolean;
}) {
  return (
    <li className={styles.crumb} data-current={status === selected ? "true" : "false"}>
      {separated ? <CrumbSep /> : null}
      <button
        type="button"
        className={`${styles.crumbLabel} ${styles.crumbButton}`}
        aria-pressed={status === selected}
        onClick={() => onSelect(status)}
      >
        <BookingStatusIcon status={status} />
        <span>{status}</span>
      </button>
    </li>
  );
}

function StatusTrail({
  label,
  steps,
  selected,
  onSelect,
}: {
  label: string;
  steps: BookingStatus[];
  selected: BookingStatus;
  onSelect: (status: BookingStatus) => void;
}) {
  return (
    <ol className={styles.breadcrumb} aria-label={label}>
      {steps.map((status, index) => (
        <TrailCrumb key={status} status={status} selected={selected} onSelect={onSelect} separated={index > 0} />
      ))}
    </ol>
  );
}

/** Display-only status map. Does not change booking transitions. */
export function BookingStatusFlow({
  status,
  type,
  offer = "",
}: {
  status: BookingStatus | "";
  type: BookingType | "";
  offer?: BookingOffer | "";
}) {
  const buy = offer === "buy";
  const fallback: BookingStatus = type === "offline" ? "pending" : "requested";
  const [selected, setSelected] = useState<BookingStatus>(status || fallback);
  const guide = STATUS_GUIDE[selected];
  const detail =
    buy && selected === "delivered"
      ? { ...guide, outbound: ["completed"] }
      : buy && selected === "completed"
        ? { ...guide, meaning: "Terminal. The purchase is finished.", inbound: ["delivered"] }
        : guide;
  const showOnline = type !== "offline";
  const showOffline = type !== "online";
  const onlineTrail = buy ? BUY_ONLINE_TRAIL : ONLINE_TRAIL;
  const offlineTrail = buy ? BUY_OFFLINE_TRAIL : OFFLINE_TRAIL;

  return (
    <div className={styles.wrap}>
      <p className={styles.intro}>
        Statuses in locked order. Online starts at requested. Offline starts at pending. Terminals are completed and
        cancelled. Online requested may cancel directly; do not require pending.
      </p>

      {showOnline ? (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Online</h2>
          <StatusTrail
            label="Online booking status trail"
            steps={onlineTrail}
            selected={selected}
            onSelect={setSelected}
          />
          <p className={styles.note}>
            Cancel from requested, pending, or confirmed only. requested → cancelled is direct; do not require pending.
          </p>
          <StatusTrail
            label="Online requested cancel"
            steps={REQUESTED_CANCEL_TRAIL}
            selected={selected}
            onSelect={setSelected}
          />
          <StatusTrail
            label="Online pending cancel"
            steps={PENDING_CANCEL_TRAIL}
            selected={selected}
            onSelect={setSelected}
          />
          <StatusTrail
            label="Online confirmed cancel"
            steps={CONFIRMED_CANCEL_TRAIL}
            selected={selected}
            onSelect={setSelected}
          />
        </section>
      ) : null}

      {showOffline ? (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Offline</h2>
          <p className={styles.note}>Offline bookings skip requested. pending goes to confirmed.</p>
          <StatusTrail
            label="Offline booking status trail"
            steps={offlineTrail}
            selected={selected}
            onSelect={setSelected}
          />
          <p className={styles.note}>Cancel from pending or confirmed only.</p>
          <StatusTrail
            label="Offline pending cancel"
            steps={PENDING_CANCEL_TRAIL}
            selected={selected}
            onSelect={setSelected}
          />
          <StatusTrail
            label="Offline confirmed cancel"
            steps={CONFIRMED_CANCEL_TRAIL}
            selected={selected}
            onSelect={setSelected}
          />
        </section>
      ) : null}

      <section className={styles.section} aria-live="polite">
        <h2 className={styles.sectionTitle}>
          <span className={styles.statusMark}>
            <BookingStatusIcon status={selected} size={18} />
            {selected}
          </span>
        </h2>
        <p className={styles.note}>{detail.meaning}</p>
        <p className={styles.note}>In: {detail.inbound.join("; ")}</p>
        <p className={styles.note}>Out: {detail.outbound.join("; ")}</p>
        <p className={styles.sr}>
          {(buy ? BOOKING_STATUSES.filter((status) => status !== "returned") : BOOKING_STATUSES).join(", ")}
        </p>
      </section>
    </div>
  );
}

/** Reads status and type from the query string. Invalid values are ignored. */
export function BookingStatusFlowFromQuery() {
  const params = useSearchParams();
  const status = asBookingStatus(params.get("status"));
  const type = asBookingType(params.get("type"));
  const offer = asBookingOffer(params.get("offer"));
  return <BookingStatusFlow key={`${status}:${type}:${offer}`} status={status} type={type} offer={offer} />;
}
