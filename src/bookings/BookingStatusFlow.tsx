"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import type { BookingStatus } from "@/lib/bookings";
import {
  OFFLINE_BRANCHES,
  OFFLINE_FLOW,
  ONLINE_BRANCHES,
  ONLINE_FLOW,
  statusDetail,
  type StatusFlowKind,
} from "./statusFlow";
import styles from "./BookingStatusFlow.module.css";

function StatusNode({
  id,
  selected,
  onSelect,
}: {
  id: BookingStatus;
  selected: boolean;
  onSelect: (id: BookingStatus) => void;
}) {
  const detail = statusDetail(id);
  return (
    <button
      type="button"
      className={styles.node}
      aria-pressed={selected}
      onClick={() => onSelect(id)}
    >
      <span className={styles.iconWrap}>
        <Icon name={detail.icon} size={18} />
      </span>
      <span className={styles.nodeLabel}>{detail.label}</span>
    </button>
  );
}

function FlowLane({
  kind,
  title,
  note,
  main,
  branches,
  selected,
  onSelect,
}: {
  kind: StatusFlowKind;
  title: string;
  note: string;
  main: BookingStatus[];
  branches: { from: BookingStatus; to: BookingStatus }[];
  selected: BookingStatus;
  onSelect: (id: BookingStatus) => void;
}) {
  return (
    <section className={styles.lane} aria-labelledby={`${kind}-flow`}>
      <h2 id={`${kind}-flow`} className={styles.laneTitle}>
        {title}
      </h2>
      <p className={styles.laneNote}>{note}</p>
      <ol className={styles.track}>
        {main.map((id, index) => (
          <li key={id} className={styles.step}>
            {index > 0 ? <span className={styles.line} aria-hidden /> : null}
            <StatusNode id={id} selected={selected === id} onSelect={onSelect} />
            {branches
              .filter((branch) => branch.from === id)
              .map((branch) => (
                <div key={branch.to} className={styles.branch}>
                  <span className={styles.branchLine} aria-hidden />
                  <StatusNode id={branch.to} selected={selected === branch.to} onSelect={onSelect} />
                </div>
              ))}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function BookingStatusFlow() {
  const [selected, setSelected] = useState<BookingStatus>("pending");
  const detail = statusDetail(selected);

  return (
    <div className={styles.wrap}>
      <FlowLane
        kind="online"
        title="Online"
        note="Send Inquiry, then photos, then pay."
        main={ONLINE_FLOW}
        branches={ONLINE_BRANCHES}
        selected={selected}
        onSelect={setSelected}
      />
      <FlowLane
        kind="offline"
        title="In-store"
        note="Offline bookings skip ready and failed."
        main={OFFLINE_FLOW}
        branches={OFFLINE_BRANCHES}
        selected={selected}
        onSelect={setSelected}
      />
      <section className={styles.detail} aria-live="polite">
        <h2 className={styles.detailTitle}>
          <Icon name={detail.icon} size={18} />
          {detail.label}
        </h2>
        <p className={styles.detailText}>{detail.summary}</p>
        <p className={styles.detailText}>
          <strong>Online. </strong>
          {detail.online}
        </p>
        <p className={styles.detailText}>
          <strong>In-store. </strong>
          {detail.offline}
        </p>
        {detail.transitions.length > 0 ? (
          <ul className={styles.transitions}>
            {detail.transitions.map((row) => (
              <li key={`${row.to}-${row.when}`}>
                {statusDetail(row.to).label}: {row.when}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.detailText}>This status has no further transition.</p>
        )}
      </section>
    </div>
  );
}
