"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createRequestedInquiry } from "@/bookings/requestedInquiry";
import { useAccountStatus } from "@/components/account/accountStatus";
import { useCatalog } from "@/products/CatalogProvider";
import { NavDates } from "@/nav/NavDates";
import { useCart } from "./CartProvider";
import { clearCustomerCart } from "./firestoreCart";
import { officeHourDeliveryOk, officeHourLabel, officeHourRangeOk, officeHourTimes, officeHoursRangeLabel } from "./officeHours";
import { cartLineCatalogName, rupees, type CartQuote } from "./rentalPrice";
import { useRentalDates } from "./RentalDatesProvider";
import { TimeMenu } from "./TimeMenu";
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
  const handover = cart.handover;
  const times = officeHourTimes();

  const blocked = Boolean(account.ready && account.signedIn && (!account.completion || !account.completion.complete));
  const buy = cart.offer === "buy";
  const timesReady = buy
    ? officeHourDeliveryOk(cart.deliveryTime)
    : officeHourRangeOk(cart.deliveryDate, cart.deliveryTime, cart.pickupDate, cart.pickupTime);
  const datesReady = buy
    ? Boolean(cart.offer === "buy" && cart.deliveryDate && timesReady && handover && quote.complete)
    : Boolean(cart.offer === "rent" && cart.deliveryDate && cart.pickupDate && timesReady && handover && quote.complete);

  if (!account.ready || !cart.ready || !account.signedIn || cart.lines.length === 0) return null;
  if (cart.offer !== "buy" && cart.offer !== "rent") return null;

  async function onCheckout() {
    if (!datesReady || sending || requested || !handover || (cart.offer !== "buy" && cart.offer !== "rent")) return;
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
        offer: cart.offer,
        deliveryDate: cart.deliveryDate,
        pickupDate: cart.pickupDate,
        deliveryTime: cart.deliveryTime,
        pickupTime: cart.pickupTime,
        handover,
        catalog,
      });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      saved = true;
      setRequested(true);
      await clearCustomerCart(account.customerId);
      router.replace("/bookings/");
    } catch {
      setError(saved ? "The booking was saved, but the cart could not be cleared." : "Request Booking could not save this booking.");
    } finally {
      setSending(false);
    }
  }

  const days = quote.days;

  return (
    <>
      <section className={styles.dates} aria-labelledby="cart-dates">
        <h2 id="cart-dates" className={styles.checkoutTitle}>
          Dates
        </h2>
        <NavDates place="cart" deliveryOnly={buy} />
        <div className={styles.times}>
          <div className={styles.timeRow}>
            <div className={styles.timeField}>
              <label id="delivery-time-label" htmlFor="delivery-time">
                Delivery Time
              </label>
              <TimeMenu
                id="delivery-time"
                labelledBy="delivery-time-label"
                value={cart.deliveryTime}
                options={times}
                placeholder="9:30…"
                formatOption={officeHourLabel}
                onChange={(startTime) => dates.chooseTimes({ startTime, endTime: cart.pickupTime })}
              />
            </div>
            {buy ? null : (
              <div className={styles.timeField}>
                <label id="pickup-time-label" htmlFor="pickup-time">
                  Pickup Time
                </label>
                <TimeMenu
                  id="pickup-time"
                  labelledBy="pickup-time-label"
                  value={cart.pickupTime}
                  options={times}
                  placeholder="9:30…"
                  formatOption={officeHourLabel}
                  onChange={(endTime) => dates.chooseTimes({ startTime: cart.deliveryTime, endTime })}
                />
              </div>
            )}
          </div>
          <p className={styles.meta}>Office hours {officeHoursRangeLabel()}.</p>
          {!buy &&
          cart.deliveryDate &&
          cart.pickupDate &&
          cart.deliveryTime &&
          cart.pickupTime &&
          cart.deliveryDate === cart.pickupDate &&
          cart.pickupTime < cart.deliveryTime ? (
            <p className={styles.error} role="alert">
              Pickup Time must be on or after Delivery Time.
            </p>
          ) : null}
        </div>
        {buy ? null : (
          <p className={styles.breakdownDays}>{days ? `${days} days` : "Choose an end date after the start date."}</p>
        )}
        {quote.offer === "mixed" ? (
          <p className={styles.error} role="alert">
            A booking cannot mix buy and rent.
          </p>
        ) : null}
      </section>
      <section className={styles.checkout} aria-labelledby="cart-handover">
        <h2 id="cart-handover" className={styles.checkoutTitle}>
          Handover
        </h2>
        <fieldset className={styles.handover} aria-labelledby="cart-handover">
          <label className={styles.handoverChoice}>
            <input
              type="radio"
              name="handover"
              value="home_delivery"
              checked={handover === "home_delivery"}
              onChange={() => cart.chooseHandover("home_delivery")}
            />
            Home delivery
          </label>
          <label className={styles.handoverChoice}>
            <input
              type="radio"
              name="handover"
              value="store_pickup"
              checked={handover === "store_pickup"}
              onChange={() => cart.chooseHandover("store_pickup")}
            />
            Store Pickup
          </label>
        </fieldset>
      </section>
      <section className={styles.checkout} aria-labelledby="cart-total">
        <h2 id="cart-total" className={styles.checkoutTitle}>
          Total
        </h2>
        <div className={styles.breakdown}>
          <ul className={styles.breakdownList}>
            {cart.lines.map((line) => {
              const name = cartLineCatalogName(line, catalog);
              const priced = quote.lines.find((item) => item.lineId === line.id);
              const lineBuy = cart.offer === "buy";
              const unit = priced?.amount != null && line.quantity > 0 ? priced.amount / line.quantity : null;
              const perDay = !lineBuy && unit != null && days ? unit / days : null;
              return (
                <li key={line.id} className={styles.breakdownLine}>
                  <p className={styles.breakdownName}>{name}</p>
                  {lineBuy && unit != null && priced?.amount != null ? (
                    <>
                      <p className={styles.meta}>{rupees(unit)} each</p>
                      <p className={styles.meta}>
                        {rupees(unit)} × {line.quantity} = {rupees(priced.amount)}
                      </p>
                    </>
                  ) : perDay != null && priced?.amount != null && days ? (
                    <>
                      <p className={styles.meta}>{rupees(perDay)} per day</p>
                      <p className={styles.meta}>
                        {rupees(perDay)} × {days} days × {line.quantity} = {rupees(priced.amount)}
                      </p>
                    </>
                  ) : (
                    <p className={styles.meta}>
                      {priced?.note || (lineBuy ? "Line total shows when the product has a buy price." : "Line total shows when the dates have a price.")}
                    </p>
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
        {quote.total == null ? (
          <p className={styles.meta}>
            {buy ? "The total shows when every line has a buy price." : "The total shows when every line has a rental price."}
          </p>
        ) : null}
      </section>
      <section className={styles.checkout} aria-labelledby="cart-checkout">
        <h2 id="cart-checkout" className={styles.checkoutTitle}>
          Request Booking
        </h2>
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
    </>
  );
}
