"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createRequestedInquiry } from "@/bookings/requestedInquiry";
import { useAccountStatus } from "@/components/account/accountStatus";
import { Shimmer } from "@/components/Shimmer";
import { useCatalog } from "@/products/CatalogProvider";
import frame from "@/components/account/AccountTabs.module.css";
import { useCart } from "./CartProvider";
import { clearCustomerCartLines } from "./firestoreCart";
import { officeHourLabel, officeHourRangeOk, officeHourTimes, officeHoursRangeLabel } from "./officeHours";
import { cartLineCatalogName, rupees, type CartQuote } from "./rentalPrice";
import { useRentalDates } from "./RentalDatesProvider";
import styles from "./CartLines.module.css";

const PROFILE_CHECKOUT_ERROR = "Complete your profile before checkout.";

export function CartCheckout({ quote }: { quote: CartQuote }) {
  const router = useRouter();
  const account = useAccountStatus();
  const cart = useCart();
  const dates = useRentalDates();
  const catalog = useCatalog();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [requested, setRequested] = useState(false);
  const times = officeHourTimes();

  const blocked = Boolean(account.ready && account.signedIn && (!account.completion || !account.completion.complete));
  const timesReady = officeHourRangeOk(cart.deliveryDate, cart.deliveryTime, cart.pickupDate, cart.pickupTime);
  const datesReady = Boolean(cart.deliveryDate && cart.pickupDate && timesReady);

  if (!account.ready || !cart.ready) {
    return (
      <div className={frame.status} aria-busy="true">
        <Shimmer className={frame.sentence} />
      </div>
    );
  }

  if (!account.signedIn || cart.lines.length === 0) return null;

  async function onCheckout() {
    if (!datesReady || sending || requested) return;
    if (!account.completion?.complete) {
      setError(PROFILE_CHECKOUT_ERROR);
      router.replace("/profile/");
      return;
    }
    if (!account.customerId || !account.authUid) {
      setError("Sign in before Request Booking.");
      return;
    }
    setSending(true);
    setError("");
    let saved = false;
    try {
      const result = await createRequestedInquiry({
        customerId: account.customerId,
        authUid: account.authUid,
        lines: cart.lines,
        deliveryDate: cart.deliveryDate,
        pickupDate: cart.pickupDate,
        deliveryTime: cart.deliveryTime,
        pickupTime: cart.pickupTime,
        catalog,
      });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      saved = true;
      setRequested(true);
      await clearCustomerCartLines(account.customerId);
      router.replace("/bookings/");
    } catch {
      setError(saved ? "The booking was saved, but the cart could not be cleared." : "Request Booking could not save this booking.");
    } finally {
      setSending(false);
    }
  }

  const days = quote.days;

  return (
    <section className={styles.checkout} aria-labelledby="cart-checkout">
      <h2 id="cart-checkout" className={styles.checkoutTitle}>
        Request Booking
      </h2>
      <div className={styles.breakdown}>
        <p className={styles.breakdownDays}>{days ? `${days} days` : "Choose an end date after the start date."}</p>
        <div className={styles.times}>
          <label className={styles.timeField}>
            Delivery time
            <select
              name="deliveryTime"
              value={cart.deliveryTime}
              onChange={(event) => dates.chooseTimes({ startTime: event.target.value, endTime: cart.pickupTime })}
            >
              <option value="">Select time</option>
              {times.map((time) => (
                <option key={time} value={time}>
                  {officeHourLabel(time)}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.timeField}>
            Pickup time
            <select
              name="pickupTime"
              value={cart.pickupTime}
              onChange={(event) => dates.chooseTimes({ startTime: cart.deliveryTime, endTime: event.target.value })}
            >
              <option value="">Select time</option>
              {times.map((time) => (
                <option key={time} value={time}>
                  {officeHourLabel(time)}
                </option>
              ))}
            </select>
          </label>
          <p className={styles.meta}>Office hours {officeHoursRangeLabel()}.</p>
          {cart.deliveryDate &&
          cart.pickupDate &&
          cart.deliveryTime &&
          cart.pickupTime &&
          cart.deliveryDate === cart.pickupDate &&
          cart.pickupTime < cart.deliveryTime ? (
            <p className={styles.error} role="alert">
              Pickup time must be on or after delivery time.
            </p>
          ) : null}
        </div>
        <ul className={styles.breakdownList}>
          {cart.lines.map((line) => {
            const name = cartLineCatalogName(line, catalog);
            const priced = quote.lines.find((item) => item.lineId === line.id);
            const perDay =
              priced?.amount != null && days && line.quantity > 0 ? priced.amount / days / line.quantity : null;
            return (
              <li key={line.id} className={styles.breakdownLine}>
                <p className={styles.breakdownName}>{name}</p>
                {perDay != null && priced?.amount != null && days ? (
                  <>
                    <p className={styles.meta}>{rupees(perDay)} per day</p>
                    <p className={styles.meta}>
                      {rupees(perDay)} × {days} days × {line.quantity} = {rupees(priced.amount)}
                    </p>
                  </>
                ) : (
                  <p className={styles.meta}>{priced?.note || "Line total shows when the dates have a price."}</p>
                )}
              </li>
            );
          })}
        </ul>
        {quote.securityDeposit != null ? (
          <p className={styles.breakdownRow}>
            <span>Security deposit</span>
            <span>{rupees(quote.securityDeposit)}</span>
          </p>
        ) : null}
        <p className={styles.breakdownRow}>
          <span>GST</span>
          <span>{quote.gst != null ? rupees(quote.gst) : "—"}</span>
        </p>
        <p className={styles.total}>
          <span>Total</span>
          <span>{quote.total != null ? rupees(quote.total) : "—"}</span>
        </p>
      </div>
      {quote.total == null ? <p className={styles.meta}>The total shows when every line has a rental price.</p> : null}
      {blocked ? (
        <>
          <p className={styles.error} role="alert">
            {PROFILE_CHECKOUT_ERROR}
          </p>
          <button type="button" className={styles.primary} disabled={!datesReady || sending || requested} onClick={() => void onCheckout()}>
            Request Booking
          </button>
        </>
      ) : (
        <button type="button" className={styles.primary} disabled={!datesReady || sending || requested} onClick={() => void onCheckout()}>
          Request Booking
        </button>
      )}
      {error && account.completion?.complete ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
