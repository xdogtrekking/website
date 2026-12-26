"use client";

import { useEffect, useRef, useState } from "react";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { getDownloadURL, ref } from "firebase/storage";
import {
  auditFromData,
  type AuditEventType,
  type BookingAudit,
  type BookingStatus,
} from "@/lib/bookings";
import { getFirebaseFirestore, getFirebaseStorage } from "@/lib/firebase";
import { rupees } from "@/cart/rentalPrice";
import { Icon } from "@/components/Icon";
import { Shimmer } from "@/components/Shimmer";
import { siteConfig } from "@/config/site";
import { formatTableWhen } from "@/lib/clock";
import { STATUS_ICONS } from "./statusFlow";
import styles from "./CustomerBooking.module.css";

function auditWhen(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
    return formatTableWhen(year ?? 0, month ?? 0, day ?? 0, Number(iso.slice(11, 13)), Number(iso.slice(14, 16))) || iso;
  }
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: siteConfig.officeHours.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(parsed);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return (
    formatTableWhen(
      Number(value("year")),
      Number(value("month")),
      Number(value("day")),
      Number(value("hour")),
      Number(value("minute")),
    ) || iso
  );
}

function isBookingStatus(value: AuditEventType): value is BookingStatus {
  return value !== "others";
}

/** Older writes put confirm photos or customer notes on a following others row. */
function attachStatusAssets(audits: BookingAudit[]): BookingAudit[] {
  const skip = new Set<string>();
  const folded = new Map<string, BookingAudit>();
  for (let index = 0; index < audits.length; index += 1) {
    const audit = audits[index];
    if (!audit || audit.eventType === "others") continue;
    const older = audits[index + 1];
    if (!older || older.eventType !== "others" || older.customerId !== audit.customerId) continue;
    const photoFold = !(audit.assets && audit.assets.length > 0) && Boolean(older.assets && older.assets.length > 0);
    const notesFold = !(audit.customerNotes) && Boolean(older.customerNotes);
    if (!photoFold && !notesFold) continue;
    const customerNotes =
      audit.customerNotes && older.customerNotes && audit.customerNotes === older.customerNotes
        ? audit.customerNotes
        : [audit.customerNotes, older.customerNotes].filter(Boolean).join(". ");
    folded.set(audit.id, {
      ...audit,
      ...(customerNotes ? { customerNotes } : {}),
      ...(photoFold && older.assets ? { assets: older.assets } : {}),
    });
    skip.add(older.id);
  }
  return audits.flatMap((audit) => {
    if (skip.has(audit.id)) return [];
    return [folded.get(audit.id) ?? audit];
  });
}

async function auditPhotoUrl(stored: string): Promise<string> {
  const value = stored.trim();
  if (!value) throw new Error("This photo is not in Storage.");
  if (/^https?:\/\//i.test(value)) return value;
  return getDownloadURL(ref(getFirebaseStorage(), value.replace(/^\/+/, "")));
}

function AuditAsset({ stored, onOpen }: { stored: string; onOpen: (src: string) => void }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let alive = true;
    void auditPhotoUrl(stored)
      .then((url) => {
        if (alive) setSrc(url);
      })
      .catch(() => {
        if (alive) setSrc("");
      });
    return () => {
      alive = false;
    };
  }, [stored]);
  if (!src) return <Shimmer width="40%" />;
  return (
    <button type="button" className={styles.evidenceBtn} aria-label="View audit photo" onClick={() => onOpen(src)}>
      <img className={styles.evidenceImg} src={src} alt="" />
    </button>
  );
}

function AuditLightbox({ src, onClose }: { src: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={dialogRef}
      className={styles.auditLightbox}
      aria-label="Audit photo"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <img className={styles.auditLightboxImg} src={src} alt="Audit photo" />
      <button type="button" className={styles.auditLightboxClose} onClick={onClose}>
        <Icon name="close" size={18} />
        Close
      </button>
    </dialog>
  );
}

function RecorderPhoto({ stored }: { stored: string }) {
  if (!stored) {
    return (
      <span className={`${styles.photo} ${styles.photoEmpty}`} aria-hidden="true">
        <Icon name="user" size={16} />
      </span>
    );
  }
  return <img className={styles.photo} src={stored} alt="" />;
}

export type BookingAuditTrailData = {
  audits: BookingAudit[];
  recorders: Record<string, { name: string; photo: string }>;
  error: string;
};

function auditTrailError(error: unknown): string {
  const code = error && typeof error === "object" && "code" in error ? String((error as { code: unknown }).code) : "";
  return code.includes("permission-denied") ? "This phone cannot read these audits." : "Could not load these audits.";
}

/** Loads the booking audit trail and recorder names for the detail desk. */
export async function loadBookingAuditTrail(bookingId: string): Promise<BookingAuditTrailData> {
  try {
    const auditSnap = await getDocs(collection(getFirebaseFirestore(), "bookings", bookingId, "audits"));
    const nextAudits = auditSnap.docs
      .flatMap((row) => {
        const audit = auditFromData(row.id, row.data() as Record<string, unknown>);
        return audit ? [audit] : [];
      })
      .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
    const people: Record<string, { name: string; photo: string }> = {};
    await Promise.all(
      [...new Set(nextAudits.map((audit) => audit.customerId))].map(async (customerId) => {
        try {
          const customer = await getDoc(doc(getFirebaseFirestore(), "customers", customerId));
          const data = customer.exists() ? customer.data() : {};
          const billingName = data.billingName;
          const photo = data.photo;
          people[customerId] = {
            name: typeof billingName === "string" && billingName.trim() ? billingName.trim() : "Unnamed customer",
            photo: typeof photo === "string" ? photo : "",
          };
        } catch {
          people[customerId] = { name: "Unnamed customer", photo: "" };
        }
      }),
    );
    return { audits: attachStatusAssets(nextAudits), recorders: people, error: "" };
  } catch (error) {
    return { audits: [], recorders: {}, error: auditTrailError(error) };
  }
}

function AuditTrailHold() {
  return (
    <div className={styles.listTable} aria-busy="true">
      <div className={`${styles.listHead} ${styles.auditHead}`}>
        <span>Reported by</span>
        <span>Event</span>
        <span>When</span>
        <span>Refund</span>
        <span>Amount</span>
      </div>
      <ul className={styles.listRows}>
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index}>
            <div className={styles.auditRow}>
              <Shimmer width="70%" />
              <Shimmer width="80%" />
              <Shimmer width="60%" />
              <Shimmer width="50%" />
              <Shimmer width="40%" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Full customer audit trail. Same fields and photos as the former audits page. */
export function CustomerBookingAuditTrail({
  bookingId,
  trail,
}: {
  bookingId: string;
  trail?: BookingAuditTrailData;
}) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">(trail ? (trail.error ? "error" : "ready") : "loading");
  const [audits, setAudits] = useState<BookingAudit[]>(trail?.audits ?? []);
  const [recorders, setRecorders] = useState<Record<string, { name: string; photo: string }>>(trail?.recorders ?? {});
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState(trail?.error ?? "");

  useEffect(() => {
    if (trail) {
      setAudits(trail.audits);
      setRecorders(trail.recorders);
      setMessage(trail.error);
      setStatus(trail.error ? "error" : "ready");
      return;
    }
    let alive = true;
    async function load() {
      setStatus("loading");
      const next = await loadBookingAuditTrail(bookingId);
      if (!alive) return;
      setAudits(next.audits);
      setRecorders(next.recorders);
      setMessage(next.error);
      setStatus(next.error ? "error" : "ready");
    }
    void load();
    return () => {
      alive = false;
    };
  }, [bookingId, trail]);

  if (status === "loading") return <AuditTrailHold />;

  if (status === "error") {
    return (
      <p className={styles.error} role="alert">
        {message}
      </p>
    );
  }

  if (audits.length === 0) {
    return <p className={styles.hitMeta}>No audit events on this booking.</p>;
  }

  return (
    <>
      <div className={styles.listTable}>
        <div className={`${styles.listHead} ${styles.auditHead}`}>
          <span>Reported by</span>
          <span>Event</span>
          <span>When</span>
          <span>Refund</span>
          <span>Amount</span>
        </div>
        <ul className={styles.listRows}>
          {audits.map((audit) => {
            const person = recorders[audit.customerId] ?? { name: "Unnamed customer", photo: "" };
            return (
              <li key={audit.id}>
                <div className={styles.auditRow}>
                  <span className={styles.identity}>
                    <RecorderPhoto stored={person.photo} />
                    <span className={styles.customerCell} title={person.name}>
                      <span className={styles.cellLabel}>Reported by</span>
                      <span className={styles.hitName}>{person.name}</span>
                    </span>
                  </span>
                  <span className={styles.statusMark} data-status={audit.eventType}>
                    {isBookingStatus(audit.eventType) ? <Icon name={STATUS_ICONS[audit.eventType]} size={16} /> : null}
                    <span className={styles.cellLabel}>Event</span>
                    <span className={styles.listId}>{audit.eventType}</span>
                  </span>
                  <span className={styles.whenCell}>
                    <span className={styles.cellLabel}>When</span>
                    {auditWhen(audit.at)}
                  </span>
                  {audit.refundType ? (
                    <span className={styles.refundCell}>
                      <span className={styles.cellLabel}>Refund</span>
                      {audit.refundType}
                    </span>
                  ) : (
                    <span className={styles.auditEmpty} />
                  )}
                  {audit.refundAmount != null ? (
                    <span className={styles.amountCell}>
                      <span className={styles.cellLabel}>Amount</span>
                      {rupees(audit.refundAmount)}
                    </span>
                  ) : (
                    <span className={styles.auditEmpty} />
                  )}
                  {audit.customerNotes ? <p className={styles.auditNotes}>{audit.customerNotes}</p> : null}
                  {audit.assets && audit.assets.length > 0 ? (
                    <div className={styles.auditAssets}>
                      {audit.assets.map((asset) => (
                        <AuditAsset key={asset.url} stored={asset.url} onOpen={setPreview} />
                      ))}
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {preview ? <AuditLightbox src={preview} onClose={() => setPreview("")} /> : null}
    </>
  );
}

export { AuditTrailHold };
