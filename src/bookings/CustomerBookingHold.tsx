import type { ReactNode } from "react";
import { Shimmer } from "@/components/Shimmer";
import { AuditTrailHold } from "./CustomerBookingAudits";
import styles from "./CustomerBooking.module.css";

const HOLD_CRUMBS = ["pending", "confirmed", "delivered", "returned", "completed"] as const;
const BUY_HOLD_CRUMBS = ["pending", "confirmed", "delivered", "completed"] as const;
const HOLD_AMOUNTS = ["Rental", "Security deposit", "GST"] as const;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className={styles.section} id={id}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

/** Layout-matched desk hold. Same chrome as the loaded booking, so the swap does not flicker. */
export function CustomerBookingHold({ id, offer }: { id: string; offer?: "buy" | "rent" }) {
  const crumbs = offer === "buy" ? BUY_HOLD_CRUMBS : HOLD_CRUMBS;
  const buy = offer === "buy";
  return (
    <div className={styles.desk} aria-busy="true">
      <div className={styles.statusTrack} id="status">
        <nav aria-label="Booking status">
          <div className={styles.crumbFlow}>
            <ol className={styles.breadcrumb}>
              {crumbs.map((step, index) => (
                <li
                  key={step}
                  className={styles.crumb}
                  data-place={index === 0 ? "start" : index === crumbs.length - 1 ? "end" : "mid"}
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
          <Section id="dates" title="Dates">
            <div className={styles.dateCard}>
              <div className={styles.datePoint}>
                <span className={styles.dateLabel}>Delivery Time</span>
                <Shimmer className={styles.holdDate} />
              </div>
              {buy ? null : (
                <>
                  <span className={styles.dateJoin} aria-hidden="true">
                    →
                  </span>
                  <div className={styles.datePoint}>
                    <span className={styles.dateLabel}>Pickup Time</span>
                    <Shimmer className={styles.holdDate} />
                  </div>
                </>
              )}
            </div>
            <Shimmer width="6.5rem" />
          </Section>

          <Section id="customer" title="Customer">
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

          <Section id="products" title="Products">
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
          <Section id="prices_total" title="Prices & Total">
            <div className={styles.breakdown}>
              <Shimmer width="4.5rem" />
              <ul className={styles.breakdownList}>
                <li className={styles.breakdownLine}>
                  <Shimmer width="40%" />
                  <Shimmer width="28%" />
                  <Shimmer width="64%" />
                </li>
              </ul>
              {(buy ? (["Sale", "GST"] as const) : HOLD_AMOUNTS).map((label) => (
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

          <Section id="delivery_pickup" title={buy ? "Delivery" : "Delivery & Pickup"}>
            <div className={styles.handoverPrices}>
              <p className={styles.row}>
                <span>Delivery</span>
                <Shimmer width="4.5rem" />
              </p>
              {buy ? null : (
                <p className={styles.row}>
                  <span>Pickup</span>
                  <Shimmer width="4.5rem" />
                </p>
              )}
            </div>
          </Section>
        </div>
      </div>

      <Section id="events" title="Events">
        <AuditTrailHold />
      </Section>
    </div>
  );
}
