"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createRequestedInquiry } from "@/bookings/requestedInquiry";
import { useAccountStatus } from "@/components/account/accountStatus";
import { useCatalog } from "@/products/CatalogProvider";
import { NavDates } from "@/nav/NavDates";
import { useCart } from "./CartProvider";
import { clearCustomerCart } from "./firestoreCart";
import { officeHourDeliveryOk, officeHourLabel, officeHourRangeOk, officeHourTimes, officeHoursRangeLabel } from "./officeHours";
import { RATE_RS_PER_KM, fetchDeliveryQuote, legsFromKmRate, type DeliveryQuote } from "./quoteDelivery";
import { cartLineCatalogName, rupees, type CartQuote } from "./rentalPrice";
import { useRentalDates } from "./RentalDatesProvider";
import { TimeMenu } from "./TimeMenu";
import { Icon } from "@/components/Icon";
import styles from "./CartLines.module.css";

const PROFILE_CHECKOUT_ERROR = "Complete your profile before checkout.";

function quoteError(error: unknown): string {
  const code =
    error && typeof error === "object" && "code" in error ? String((error as { code: unknown }).code) : "";
  const message =
    error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message) : "";
  if ((code.includes("failed-precondition") || code.includes("invalid-argument") || code.includes("unavailable")) && message) {
    return message;
  }
  return "Delivery distance could not be quoted.";
}

export function CartCheckout({ quote }: { quote: CartQuote }) {
  const router = useRouter();
  const account = useAccountStatus();
  const cart = useCart();
  const dates = useRentalDates();
  const catalog = useCatalog();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [requested, setRequested] = useState(false);
  const [deliveryQuote, setDeliveryQuote] = useState<DeliveryQuote | null>(null);
  const [quoteReady, setQuoteReady] = useState(false);
  const [quoting, setQuoting] = useState(false);
  const [addressConfirmed, setAddressConfirmed] = useState(false);
  const [openBreakdown, setOpenBreakdown] = useState(false);
  const handover = cart.handover;
  const times = officeHourTimes();
  const buy = cart.offer === "buy";

  const blocked = Boolean(account.ready && account.signedIn && (!account.completion || !account.completion.complete));
  const timesReady = buy
    ? officeHourDeliveryOk(cart.deliveryTime)
    : officeHourRangeOk(cart.deliveryDate, cart.deliveryTime, cart.pickupDate, cart.pickupTime);
  const datesReady = buy
    ? Boolean(cart.offer === "buy" && cart.deliveryDate && timesReady && handover && quote.complete)
    : Boolean(cart.offer === "rent" && cart.deliveryDate && cart.pickupDate && timesReady && handover && quote.complete);

  useEffect(() => {
    if (!handover || !account.ready || !account.signedIn || !account.customerId) {
      setDeliveryQuote(null);
      setQuoteReady(false);
      setQuoting(false);
      return;
    }
    if (handover === "store_pickup") {
      setDeliveryQuote(legsFromKmRate(0, RATE_RS_PER_KM, buy ? "buy" : "rent"));
      setQuoteReady(true);
      setQuoting(false);
      setError("");
      return;
    }
    if (!addressConfirmed) {
      setDeliveryQuote(null);
      setQuoteReady(false);
      setQuoting(false);
      setError("");
      return;
    }
    if (!account.location) {
      setDeliveryQuote(null);
      setQuoteReady(false);
      setQuoting(false);
      setError("Add a map pin on your profile before home delivery.");
      return;
    }
    const dest = account.location;
    const offer = buy ? "buy" : "rent";
    let cancelled = false;
    setQuoteReady(false);
    setDeliveryQuote(null);
    setQuoting(true);
    void fetchDeliveryQuote({ dest, offer })
      .then((quoted) => {
        if (cancelled) return;
        setDeliveryQuote(quoted);
        setQuoteReady(true);
        setError("");
      })
      .catch((failed: unknown) => {
        if (cancelled) return;
        setDeliveryQuote(null);
        setQuoteReady(false);
        setError(quoteError(failed));
      })
      .finally(() => {
        if (!cancelled) setQuoting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [handover, buy, addressConfirmed, account.ready, account.signedIn, account.customerId, account.location]);

  if (!account.ready || !cart.ready || !account.signedIn || cart.lines.length === 0) return null;
  if (cart.offer !== "buy" && cart.offer !== "rent") return null;

  const delivery = deliveryQuote != null ? Math.round(deliveryQuote.delivery) : null;
  const pickup = buy ? 0 : deliveryQuote != null ? Math.round(deliveryQuote.pickup) : null;
  const legsReady = quoteReady && delivery != null && pickup != null;
  const payableTotal =
    quote.total != null && legsReady ? Math.round(quote.total + delivery + (buy ? 0 : pickup)) : null;
  const homeDelivery = handover === "home_delivery";
  const confirmOk = !homeDelivery || addressConfirmed;
  const canSend = datesReady && legsReady && confirmOk && !sending && !requested && !blocked && !quoting;

  async function onCheckout() {
    if (!canSend || !handover || (cart.offer !== "buy" && cart.offer !== "rent") || delivery == null || pickup == null) {
      return;
    }
    if (!account.completion?.complete) {
      setError(PROFILE_CHECKOUT_ERROR);
      router.replace("/profile/");
      return;
    }
    if (!account.customerId || !account.authUid) {
      setError("Sign in before Request Booking.");
      return;
    }
    if (homeDelivery && !account.address) {
      setError("Add a profile address before home delivery.");
      router.replace("/profile/");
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
        delivery,
        pickup,
        ...(homeDelivery && deliveryQuote ? { km: deliveryQuote.km } : {}),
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
                onChange={(startTime) => {
                  const endTime = startTime;
                  if (!buy && dates.start && !dates.end) {
                    dates.chooseDates({ start: dates.start, end: dates.start, startTime, endTime });
                    return;
                  }
                  dates.chooseTimes({ startTime, endTime });
                }}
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
              onChange={() => {
                setAddressConfirmed(false);
                cart.chooseHandover("home_delivery");
              }}
            />
            Home delivery
          </label>
          <label className={styles.handoverChoice}>
            <input
              type="radio"
              name="handover"
              value="store_pickup"
              checked={handover === "store_pickup"}
              onChange={() => {
                setAddressConfirmed(false);
                cart.chooseHandover("store_pickup");
              }}
            />
            Store Pickup
          </label>
        </fieldset>
        {homeDelivery ? (
          <>
            {account.address ? <p className={styles.addressText}>{account.address}</p> : null}
            <label className={styles.addressConfirm}>
              <input
                type="checkbox"
                checked={addressConfirmed}
                onChange={(event) => setAddressConfirmed(event.target.checked)}
              />
              My profile address is the delivery address
            </label>
          </>
        ) : null}
      </section>
      <section className={styles.checkout} aria-labelledby="cart-breakdown">
        <button
          type="button"
          id="cart-breakdown"
          className={styles.breakdownToggle}
          aria-expanded={openBreakdown}
          aria-controls="cart-breakdown-panel"
          onClick={() => setOpenBreakdown((open) => !open)}
        >
          <span>Breakdown</span>
          <span className={styles.breakdownChevron} aria-hidden>
            <Icon name="chevron-down" size={18} />
          </span>
        </button>
        <div id="cart-breakdown-panel" className={styles.fold} data-open={openBreakdown ? "true" : "false"}>
          <div className={styles.foldInner}>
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
            <p className={styles.breakdownRow}>
              <span>{buy ? "Sale" : "Rental"}</span>
              <span>
                {quote.lines.every((line) => line.amount != null)
                  ? rupees(quote.lines.reduce((sum, line) => sum + (line.amount ?? 0), 0))
                  : "—"}
              </span>
            </p>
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
            <p className={styles.breakdownRow}>
              <span>Delivery & Pickup</span>
              <span>
                {quoting
                  ? "…"
                  : delivery != null && pickup != null
                    ? rupees(delivery + pickup)
                    : "—"}
              </span>
            </p>
            {deliveryQuote && !quoting ? (
              <p className={styles.meta}>
                {buy
                  ? `Delivery ${deliveryQuote.km.toLocaleString("en-IN", { maximumFractionDigits: 1 })} km × ${RATE_RS_PER_KM}₹/km`
                  : `Delivery ${deliveryQuote.km.toLocaleString("en-IN", { maximumFractionDigits: 1 })} km × ${RATE_RS_PER_KM}₹/km · Pickup ${deliveryQuote.km.toLocaleString("en-IN", { maximumFractionDigits: 1 })} km × ${RATE_RS_PER_KM}₹/km`}
              </p>
            ) : null}
          </div>
        </div>
      </section>
      <section className={styles.checkout} aria-labelledby="cart-total">
        <h2 id="cart-total" className={styles.checkoutTitle}>
          Total
        </h2>
        <p className={styles.total}>
          <span>Total</span>
          <span>{payableTotal != null ? rupees(payableTotal) : "—"}</span>
        </p>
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
            <button type="button" className={styles.primary} disabled={!canSend} onClick={() => void onCheckout()}>
              Request Booking
            </button>
          </>
        ) : (
          <button type="button" className={styles.primary} disabled={!canSend} onClick={() => void onCheckout()}>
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
