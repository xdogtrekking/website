import type { ReactNode } from "react";
import Link from "next/link";
import { Shimmer } from "@/components/Shimmer";
import styles from "./CustomerBooking.module.css";

const HOLD_CRUMBS = ["pending", "confirmed", "delivered", "returned", "completed"] as const;
const HOLD_AMOUNTS = ["Rental", "Delivery", "Pickup", "Security deposit", "GST"] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

/** Layout-matched desk hold. Same chrome as the loaded booking, so the swap does not flicker. */
export function CustomerBookingHold({ id }: { id: string }) {
  const auditsHref = id ? `/bookings/audits/?id=${encodeURIComponent(id)}` : "/bookings/";
  return (
    <div className={styles.desk} aria-busy="true">
      <div className={styles.statusTrack}>
        <nav aria-label="Booking status">
          <div className={styles.crumbFlow}>
            <ol className={styles.breadcrumb}>
              {HOLD_CRUMBS.map((step, index) => (
                <li
                  key={step}
                  className={styles.crumb}
                  data-place={index === 0 ? "start" : index === HOLD_CRUMBS.length - 1 ? "end" : "mid"}
                >
                  <span className={styles.crumbShape}>
                    <span className={styles.crumbLabel}>
                      <Shimmer className={styles.holdCrumb} />
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </nav>
        <Shimmer width="6.5rem" />
      </div>

      <div className={styles.identityStrip}>
        <Shimmer width="5.5rem" />
        <Shimmer width="3.5rem" />
        <Shimmer width="4.5rem" />
        <Shimmer className={styles.holdPill} />
      </div>

      <div className={styles.deskGrid}>
        <div className={styles.deskFacts}>
          <Section title="Dates">
            <div className={styles.dateCard}>
              <div className={styles.datePoint}>
                <span className={styles.dateLabel}>Delivery</span>
                <Shimmer className={styles.holdDate} />
              </div>
              <span className={styles.dateJoin} aria-hidden="true">
                →
              </span>
              <div className={styles.datePoint}>
                <span className={styles.dateLabel}>Pickup</span>
                <Shimmer className={styles.holdDate} />
              </div>
            </div>
          </Section>

          <Section title="Customer">
            <div className={styles.chosen}>
              <div className={styles.identity}>
                <Shimmer className={styles.holdPhoto} />
                <span className={styles.itemCopy}>
                  <Shimmer width="48%" />
                  <Shimmer width="64%" />
                  <Shimmer width="56%" />
                </span>
              </div>
            </div>
          </Section>

          <Section title="Products">
            <ul className={styles.items}>
              <li className={styles.item}>
                <div className={styles.itemHead}>
                  <Shimmer className={styles.holdPhoto} />
                  <span className={styles.itemCopy}>
                    <Shimmer width="52%" />
                    <Shimmer width="72%" />
                  </span>
                </div>
              </li>
            </ul>
          </Section>
        </div>

        <div className={styles.deskMoney}>
          <Section title="Prices & Total">
            <div className={styles.breakdown}>
              <Shimmer width="4.5rem" />
              <ul className={styles.breakdownList}>
                <li className={styles.breakdownLine}>
                  <Shimmer width="40%" />
                  <Shimmer width="28%" />
                  <Shimmer width="64%" />
                </li>
              </ul>
              {HOLD_AMOUNTS.map((label) => (
                <p key={label} className={styles.row}>
                  <span>{label}</span>
                  <Shimmer width="4.5rem" />
                </p>
              ))}
              <p className={styles.total}>
                <span>Total</span>
                <Shimmer width="5rem" />
              </p>
            </div>
          </Section>
        </div>
      </div>

      <Section title="Status changes">
        <ul className={styles.statusAuditList}>
          <li className={styles.statusAuditRow}>
            <Shimmer className={styles.holdPill} />
            <Shimmer width="8rem" />
          </li>
          <li className={styles.statusAuditRow}>
            <Shimmer className={styles.holdPill} />
            <Shimmer width="8rem" />
          </li>
        </ul>
      </Section>

      <div className={styles.eventsAction}>
        <Link className={styles.ghost} href={auditsHref}>
          Audit Events
        </Link>
      </div>
    </div>
  );
}
