"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs, orderBy, query, where } from "firebase/firestore";
import { bookingDetailHref, bookingFromData, bookingHandoverLabel, bookingWhen, handoverLegLabels, type BookingDoc } from "@/lib/bookings";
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
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!signedIn || !customerId) {
      setStatus("idle");
      setRows([]);
      return;
    }
    let cancelled = false;
    async function load() {
      setStatus("loading");
      try {
        const snap = await getDocs(
          query(
            collection(getFirebaseFirestore(), "bookings"),
            where("customerId", "==", customerId),
            orderBy("createdAt", "desc"),
          ),
        );
        if (cancelled) return;
        const next = snap.docs.flatMap((row) => {
          const booking = bookingFromData(row.id, row.data() as Record<string, unknown>);
          return booking ? [booking] : [];
        });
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
    <ul className={styles.list}>
      {rows.map((row) => {
        const legs = handoverLegLabels(row.handover);
        return (
          <li key={row.id} className={styles.card}>
            <p className={styles.heading}>
              <Link href={bookingDetailHref(row.id)}>
                {row.type === "offline" ? "In-store" : "Online"} · {row.status}
              </Link>
            </p>
            <p className={styles.meta}>
              {legs.start} {bookingWhen(row.deliveryDate)}
            </p>
            <p className={styles.meta}>
              {legs.end} {bookingWhen(row.pickupDate)} · {row.days} days
            </p>
            {row.handover ? <p className={styles.meta}>{bookingHandoverLabel(row.handover)}</p> : null}
            <p className={styles.meta}>{row.id}</p>
            <dl className={styles.split}>
              <div>
                <dt>Rental</dt>
                <dd>{rupees(row.totalPrices.rental)}</dd>
              </div>
              {row.totalPrices.delivery > 0 ? (
                <div>
                  <dt>{legs.start}</dt>
                  <dd>{rupees(row.totalPrices.delivery)}</dd>
                </div>
              ) : null}
              {row.totalPrices.pickup > 0 ? (
                <div>
                  <dt>{legs.end}</dt>
                  <dd>{rupees(row.totalPrices.pickup)}</dd>
                </div>
              ) : null}
              <div>
                <dt>Security deposit</dt>
                <dd>{rupees(row.totalPrices.security)}</dd>
              </div>
              <div className={styles.total}>
                <dt>Total</dt>
                <dd>{rupees(row.totalPrices.amount)}</dd>
              </div>
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
