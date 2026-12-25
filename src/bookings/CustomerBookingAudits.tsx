"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import {
  auditFromData,
  bookingDetailHref,
  bookingFromData,
  isBookingId,
  type BookingAudit,
  type BookingDoc,
} from "@/lib/bookings";
import { getFirebaseFirestore } from "@/lib/firebase";
import { useAccountStatus } from "@/components/account/accountStatus";
import { Icon } from "@/components/Icon";
import { Shimmer } from "@/components/Shimmer";
import { STATUS_ICONS } from "./statusFlow";
import type { BookingStatus } from "@/lib/bookings";
import styles from "./CustomerBooking.module.css";

function auditWhen(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    const date = iso.slice(0, 10);
    return date || iso;
  }
  return parsed.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isBookingStatus(value: BookingAudit["eventType"]): value is BookingStatus {
  return value !== "others";
}

/** Customer audit list. Docs: audience customer sees what happened and the date only. */
export function CustomerBookingAudits() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const account = useAccountStatus();
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "denied" | "error">("loading");
  const [booking, setBooking] = useState<BookingDoc | null>(null);
  const [audits, setAudits] = useState<BookingAudit[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!account.ready) return;
    if (!account.signedIn) {
      router.replace("/login/");
      return;
    }
    if (!isBookingId(id)) {
      setStatus("missing");
      setMessage("This booking is not in Firestore.");
      return;
    }
    let alive = true;
    async function load() {
      setStatus("loading");
      try {
        const snap = await getDoc(doc(getFirebaseFirestore(), "bookings", id));
        if (!alive) return;
        if (!snap.exists()) {
          setBooking(null);
          setAudits([]);
          setStatus("missing");
          setMessage("This booking is not in Firestore.");
          return;
        }
        const next = bookingFromData(snap.id, snap.data() as Record<string, unknown>);
        if (!next || next.customerId !== account.customerId) {
          setBooking(null);
          setAudits([]);
          setStatus(next ? "denied" : "error");
          setMessage(next ? "This phone cannot read this booking." : "This booking record is not valid.");
          return;
        }
        const auditSnap = await getDocs(collection(getFirebaseFirestore(), "bookings", next.id, "audits"));
        if (!alive) return;
        const nextAudits = auditSnap.docs
          .flatMap((row) => {
            const audit = auditFromData(row.id, row.data() as Record<string, unknown>);
            return audit && audit.audience.includes("customer") ? [audit] : [];
          })
          .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
        setBooking(next);
        setAudits(nextAudits);
        setMessage("");
        setStatus("ready");
      } catch (error) {
        if (!alive) return;
        const code = error && typeof error === "object" && "code" in error ? String((error as { code: unknown }).code) : "";
        setStatus(code.includes("permission-denied") ? "denied" : "error");
        setMessage(code.includes("permission-denied") ? "This phone cannot read this booking." : "Could not load these audits.");
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [account.ready, account.signedIn, account.customerId, id, router]);

  if (!account.ready || status === "loading") {
    return (
      <div className={styles.desk} aria-busy="true">
        <Shimmer width="40%" />
        <div className={styles.listTable}>
          <div className={styles.listHead}>
            <span>Event</span>
            <span>When</span>
          </div>
          <ul className={styles.listRows}>
            {Array.from({ length: 4 }, (_, index) => (
              <li key={index}>
                <div className={styles.auditRow}>
                  <Shimmer width="80%" />
                  <Shimmer width="60%" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (status !== "ready" || !booking) {
    return (
      <p className={styles.error} role="alert">
        {message}
      </p>
    );
  }

  return (
    <div className={styles.desk}>
      <p className={styles.hitMeta}>
        {booking.type} · {booking.status} · {booking.id}
      </p>
      <p className={styles.hitMeta}>
        <Link href={bookingDetailHref(booking.id)}>Back to booking</Link>
      </p>
      {audits.length === 0 ? (
        <p className={styles.hitMeta}>No audit events on this booking.</p>
      ) : (
        <div className={styles.listTable}>
          <div className={styles.listHead}>
            <span>Event</span>
            <span>When</span>
          </div>
          <ul className={styles.listRows}>
            {audits.map((audit) => (
              <li key={audit.id}>
                <div className={styles.auditRow}>
                  <span className={styles.statusMark} data-status={audit.eventType}>
                    {isBookingStatus(audit.eventType) ? <Icon name={STATUS_ICONS[audit.eventType]} size={16} /> : null}
                    <span className={styles.cellLabel}>Event</span>
                    <span className={styles.listId}>{audit.eventType}</span>
                  </span>
                  <span>
                    <span className={styles.cellLabel}>When</span>
                    {auditWhen(audit.at)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
