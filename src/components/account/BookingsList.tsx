"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, doc, getDoc, getDocs, orderBy, query, where } from "firebase/firestore";
import { bookingDetailHref, bookingFromData, bookingWhen, type BookingDoc } from "@/lib/bookings";
import { getFirebaseFirestore } from "@/lib/firebase";
import { rupees } from "@/cart/rentalPrice";
import { Shimmer } from "@/components/Shimmer";
import { useAccountStatus } from "./accountStatus";
import frame from "./AccountTabs.module.css";
import styles from "./BookingsList.module.css";

function readError(error: unknown): "denied" | "index" | "error" {
  const code = error && typeof error === "object" && "code" in error ? String((error as { code: unknown }).code) : "";
  if (code.includes("permission-denied")) return "denied";
  if (code.includes("failed-precondition")) return "index";
  return "error";
}

function WaitingLine() {
  return (
    <div className={frame.status} aria-busy="true">
      <Shimmer className={frame.sentence} />
    </div>
  );
}

export function BookingsList() {
  const { ready, signedIn, customerId } = useAccountStatus();
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "denied" | "index" | "error">("idle");
  const [rows, setRows] = useState<BookingDoc[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!signedIn || !customerId) {
      setStatus("idle");
      setRows([]);
      setCustomerName("");
      return;
    }
    const signedInCustomerId = customerId;
    let cancelled = false;
    async function load() {
      setStatus("loading");
      try {
        const snap = await getDocs(
          query(
            collection(getFirebaseFirestore(), "bookings"),
            where("customerId", "==", signedInCustomerId),
            orderBy("createdAt", "desc"),
          ),
        );
        if (cancelled) return;
        const next = snap.docs.flatMap((row) => {
          const booking = bookingFromData(row.id, row.data() as Record<string, unknown>);
          return booking ? [booking] : [];
        });
        let billingName = "";
        try {
          const customerSnap = await getDoc(doc(getFirebaseFirestore(), "customers", signedInCustomerId));
          const stored = customerSnap.exists() ? customerSnap.data().billingName : "";
          billingName = typeof stored === "string" ? stored.trim() : "";
        } catch {
          billingName = "";
        }
        setCustomerName(billingName || signedInCustomerId);
        setRows(next);
        setMessage(next.length === 0 ? "No bookings yet." : "");
        setStatus("ready");
      } catch (error) {
        if (cancelled) return;
        const kind = readError(error);
        setStatus(kind);
        setMessage(
          kind === "denied"
            ? "This phone cannot read bookings."
            : kind === "index"
              ? "Bookings are not ready yet."
              : "Could not load bookings.",
        );
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [ready, signedIn, customerId]);

  if (!ready || (signedIn && customerId && status === "idle")) return <WaitingLine />;
  if (!signedIn) return null;
  if (status === "loading") return <WaitingLine />;
  if (status === "denied" || status === "index" || status === "error") {
    return (
      <p className={status === "error" ? styles.error : styles.status} role={status === "error" ? "alert" : "status"}>
        {message}
      </p>
    );
  }
  if (status === "ready" && rows.length === 0) {
    return <p className={styles.status}>{message}</p>;
  }

  return (
    <div className={styles.listWrap}>
      <div className={styles.listTable}>
        <div className={styles.listHead}>
          <span>ID</span>
          <span>Customer</span>
          <span>Status</span>
          <span>Delivery Time</span>
          <span>Pickup Time</span>
          <span>Days</span>
          <span>Total</span>
        </div>
        <ul className={styles.listRows}>
          {rows.map((row) => (
              <li key={row.id}>
                <Link href={bookingDetailHref(row.id)} className={styles.listRow}>
                  <span className={styles.idCell}>
                    <span className={styles.cellLabel}>ID</span>
                    {row.id}
                  </span>
                  <span className={styles.customerCell} title={customerName}>
                    <span className={styles.cellLabel}>Customer</span>
                    {customerName}
                  </span>
                  <span className={styles.statusCell}>
                    <span className={styles.cellLabel}>Status</span>
                    {row.type === "offline" ? "In-store" : "Online"} · {row.status}
                  </span>
                  <span className={styles.whenCell}>
                    <span className={styles.cellLabel}>Delivery Time</span>
                    {bookingWhen(row.deliveryDate)}
                  </span>
                  <span className={styles.whenCell}>
                    <span className={styles.cellLabel}>Pickup Time</span>
                    {row.offer === "rent" ? bookingWhen(row.pickupDate) : "—"}
                  </span>
                  <span className={styles.daysCell}>
                    <span className={styles.cellLabel}>Days</span>
                    {row.offer === "rent" ? row.days : "—"}
                  </span>
                  <span className={styles.totalCell}>
                    <span className={styles.cellLabel}>Total</span>
                    {rupees(row.totalPrices.amount)}
                  </span>
                  <dl className={styles.split}>
                    {row.offer === "buy" ? (
                      <div>
                        <dt>Sale</dt>
                        <dd>{rupees(row.totalPrices.sale)}</dd>
                      </div>
                    ) : (
                      <div>
                        <dt>Rental</dt>
                        <dd>{rupees(row.totalPrices.rental)}</dd>
                      </div>
                    )}
                    {row.totalPrices.delivery > 0 ? (
                      <div>
                        <dt>Delivery</dt>
                        <dd>{rupees(row.totalPrices.delivery)}</dd>
                      </div>
                    ) : null}
                    {row.offer === "rent" && row.totalPrices.pickup > 0 ? (
                      <div>
                        <dt>Pickup</dt>
                        <dd>{rupees(row.totalPrices.pickup)}</dd>
                      </div>
                    ) : null}
                    {row.offer === "rent" ? (
                      <div>
                        <dt>Security deposit</dt>
                        <dd>{rupees(row.totalPrices.security)}</dd>
                      </div>
                    ) : null}
                  </dl>
                </Link>
              </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
