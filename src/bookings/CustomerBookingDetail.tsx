"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { getDownloadURL, ref } from "firebase/storage";
import {
  auditFromData,
  bookingAuditsHref,
  bookingFromData,
  bookingHandoverLabel,
  bookingWhen,
  isBookingId,
  type BookingAudit,
  type BookingDoc,
} from "@/lib/bookings";
import { getFirebaseFirestore, getFirebaseStorage } from "@/lib/firebase";
import { gstOnAmount, rentalAmountForDays, rupees } from "@/cart/rentalPrice";
import { useAccountStatus } from "@/components/account/accountStatus";
import { Icon } from "@/components/Icon";
import { useCatalog } from "@/products/CatalogProvider";
import { CustomerBookingHold } from "./CustomerBookingHold";
import { CustomerBookingStatus } from "./CustomerBookingStatus";
import styles from "./CustomerBooking.module.css";

type ChosenCustomer = {
  id: string;
  billingName: string;
  phone: string;
  alternatePhone: string;
  email: string;
  photo: string;
  address: string;
  mapUrl: string;
};

type LineView = {
  key: string;
  kind: "product" | "combo";
  catalogId: string;
  name: string;
  qty: number;
  size: string;
  gst: number | undefined;
  dayPrices: { days: number; price: number; discountedPrice?: number }[];
  photo: string;
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function mapUrlFrom(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const point = value as { latitude?: unknown; longitude?: unknown };
  if (typeof point.latitude !== "number" || typeof point.longitude !== "number") return "";
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) return "";
  return `https://www.google.com/maps/search/?api=1&query=${point.latitude},${point.longitude}`;
}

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

function quotedGst(lines: LineView[], days: number): number | null {
  if (lines.length === 0 || days < 1) return null;
  let total = 0;
  for (const line of lines) {
    const unit = rentalAmountForDays(line.dayPrices, days);
    if (unit == null) return null;
    total += gstOnAmount(unit * line.qty, line.gst);
  }
  return Math.round(total * 100) / 100;
}

function invoiceStoragePath(booking: BookingDoc): string {
  const stored = booking.invoice ?? "";
  if (stored.startsWith("bookings/") && stored.endsWith("/invoice.pdf")) return stored;
  return `bookings/${booking.id}/invoice.pdf`;
}

async function invoiceUrl(path: string): Promise<string | null> {
  try {
    return await getDownloadURL(ref(getFirebaseStorage(), path));
  } catch {
    return null;
  }
}

async function loadCustomer(id: string): Promise<ChosenCustomer | null> {
  const snap = await getDoc(doc(getFirebaseFirestore(), "customers", id));
  if (!snap.exists()) return null;
  const data = snap.data() as Record<string, unknown>;
  return {
    id: snap.id,
    billingName: text(data.billingName) || snap.id,
    phone: text(data.phone),
    alternatePhone: text(data.alternatePhone),
    email: text(data.email),
    photo: text(data.photo),
    address: text(data.address),
    mapUrl: mapUrlFrom(data.location),
  };
}

async function loadStatusAudits(bookingId: string): Promise<BookingAudit[]> {
  const snap = await getDocs(collection(getFirebaseFirestore(), "bookings", bookingId, "audits"));
  return snap.docs
    .flatMap((row) => {
      const audit = auditFromData(row.id, row.data() as Record<string, unknown>);
      return audit && audit.eventType !== "others" && audit.audience.includes("customer") ? [audit] : [];
    })
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

/** Read-only customer booking desk. No status actions and no invoice generate. */
export function CustomerBookingDetail() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const account = useAccountStatus();
  const catalog = useCatalog();
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "denied" | "error">("loading");
  const [booking, setBooking] = useState<BookingDoc | null>(null);
  const [customer, setCustomer] = useState<ChosenCustomer | null>(null);
  const [lines, setLines] = useState<LineView[]>([]);
  const [invoiceHref, setInvoiceHref] = useState<string | null>(null);
  const [statusAudits, setStatusAudits] = useState<BookingAudit[]>([]);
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
      setStatus((current) => (current === "ready" ? "ready" : "loading"));
      try {
        const snap = await getDoc(doc(getFirebaseFirestore(), "bookings", id));
        if (!alive) return;
        if (!snap.exists()) {
          setBooking(null);
          setStatus("missing");
          setMessage("This booking is not in Firestore.");
          return;
        }
        const next = bookingFromData(snap.id, snap.data() as Record<string, unknown>);
        if (!next || next.customerId !== account.customerId) {
          setBooking(null);
          setStatus(next ? "denied" : "error");
          setMessage(next ? "This phone cannot read this booking." : "This booking record is not valid.");
          return;
        }
        const nextLines = next.items.map((item, index) => {
          const kind = item.comboId ? "combo" : "product";
          const catalogId = item.comboId || item.productId || "";
          const combo = kind === "combo" ? catalog.combos.find((row) => row.id === catalogId) : undefined;
          const product = kind === "product" ? catalog.products.find((row) => row.id === catalogId) : undefined;
          const record = combo ?? product;
          const photo = record?.photos?.[0];
          return {
            key: `${kind}:${catalogId}:${index}`,
            kind,
            catalogId,
            name: record?.name || catalogId,
            qty: item.qty,
            size: item.size || "",
            gst: record?.gst,
            dayPrices: item.dayPrices ?? record?.dayPrices ?? [],
            photo: photo?.listingUrl || photo?.url || record?.ogImageUrl || "",
          } satisfies LineView;
        });
        const canOpenInvoice = next.status !== "pending" && next.status !== "requested";
        const [chosen, invoice, audits] = await Promise.all([
          loadCustomer(next.customerId),
          canOpenInvoice ? invoiceUrl(invoiceStoragePath(next)) : Promise.resolve(null),
          loadStatusAudits(next.id),
        ]);
        if (!alive) return;
        setBooking(next);
        setCustomer(chosen);
        setLines(nextLines);
        setInvoiceHref(invoice);
        setStatusAudits(audits);
        setMessage("");
        setStatus("ready");
      } catch (error) {
        if (!alive) return;
        const code = error && typeof error === "object" && "code" in error ? String((error as { code: unknown }).code) : "";
        setStatus(code.includes("permission-denied") ? "denied" : "error");
        setMessage(code.includes("permission-denied") ? "This phone cannot read this booking." : "Could not load this booking.");
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [account.ready, account.signedIn, account.customerId, catalog.combos, catalog.products, id, router]);

  if (!account.ready || status === "loading") {
    return <CustomerBookingHold id={id} />;
  }

  if (status !== "ready" || !booking) {
    return (
      <p className={styles.error} role="alert">
        {message}
      </p>
    );
  }

  const gstPreview = quotedGst(lines, booking.days);

  return (
    <div className={styles.desk}>
      <CustomerBookingStatus type={booking.type} status={booking.status} paid={Boolean(booking.payment)} />
      <div className={styles.identityStrip}>
        <span className={styles.hitName}>{booking.id}</span>
        <span className={styles.hitMeta}>{booking.type}</span>
        <span className={styles.hitMeta}>{booking.source}</span>
        <span className={styles.statusPill} data-status={booking.status}>
          {booking.status}
        </span>
      </div>

      <div className={styles.deskGrid}>
        <div className={styles.deskFacts}>
          <Section title="Dates">
            <div className={styles.dateCard}>
              <div className={styles.datePoint}>
                <span className={styles.dateLabel}>Delivery</span>
                <span className={styles.dateValue}>{bookingWhen(booking.deliveryDate)}</span>
              </div>
              <span className={styles.dateJoin} aria-hidden="true">
                →
              </span>
              <div className={styles.datePoint}>
                <span className={styles.dateLabel}>Pickup</span>
                <span className={styles.dateValue}>{bookingWhen(booking.pickupDate)}</span>
              </div>
            </div>
            {booking.handover ? <p className={styles.hitMeta}>{bookingHandoverLabel(booking.handover)}</p> : null}
          </Section>

          <Section title="Customer">
            {customer ? (
              <div className={customer.mapUrl ? `${styles.chosen} ${styles.chosenMap}` : styles.chosen}>
                <div className={styles.identity}>
                  {customer.photo ? (
                    <img className={styles.photo} src={customer.photo} alt="" />
                  ) : (
                    <span className={styles.photoHold} />
                  )}
                  <span className={styles.itemCopy}>
                    <span className={styles.hitName}>{customer.billingName}</span>
                    <span className={styles.hitMeta}>
                      {customer.id} · {customer.phone}
                    </span>
                    {customer.alternatePhone ? <span className={styles.hitMeta}>Alt {customer.alternatePhone}</span> : null}
                    {customer.email ? <span className={styles.hitMeta}>{customer.email}</span> : null}
                    {customer.address ? <span className={styles.hitMeta}>{customer.address}</span> : null}
                  </span>
                </div>
                {customer.mapUrl ? (
                  <a
                    className={styles.mapLink}
                    href={customer.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open map"
                  >
                    <Icon name="map-pin" size={16} />
                  </a>
                ) : null}
              </div>
            ) : (
              <p className={styles.hitMeta}>{booking.customerId}</p>
            )}
          </Section>

          <Section title="Products">
            <ul className={styles.items}>
              {lines.map((line) => (
                <li key={line.key} className={styles.item}>
                  <div className={styles.itemHead}>
                    {line.photo ? <img className={styles.thumb} src={line.photo} alt="" /> : <span className={styles.thumbHold} />}
                    <span className={styles.itemCopy}>
                      <span className={styles.hitName}>{line.name}</span>
                      <span className={styles.hitMeta}>
                        {line.kind} · {line.catalogId}
                        {line.size ? ` · ${line.size}` : ""} · qty {line.qty}
                      </span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <div className={styles.deskMoney}>
          <Section title="Prices & Total">
            <div className={styles.breakdown}>
              <p className={styles.breakdownDays}>{booking.days} days</p>
              <ul className={styles.breakdownList}>
                {lines.map((line) => {
                  const perDay = rentalAmountForDays(line.dayPrices, booking.days);
                  const amount = perDay == null ? null : Math.round(perDay * line.qty * 100) / 100;
                  return (
                    <li key={line.key} className={styles.breakdownLine}>
                      <p className={styles.breakdownName}>{line.name}</p>
                      {amount != null && perDay != null ? (
                        <>
                          <p className={styles.hitMeta}>{rupees(perDay)} per day</p>
                          <p className={styles.hitMeta}>
                            {rupees(perDay)} × {booking.days} days × {line.qty} = {rupees(amount)}
                          </p>
                        </>
                      ) : (
                        <p className={styles.hitMeta}>No rental price is set for these days.</p>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className={styles.row}>
                <span>Rental</span>
                <span>{rupees(booking.totalPrices.rental)}</span>
              </p>
              {booking.totalPrices.delivery > 0 ? (
                <p className={styles.row}>
                  <span>Delivery</span>
                  <span>{rupees(booking.totalPrices.delivery)}</span>
                </p>
              ) : null}
              {booking.totalPrices.pickup > 0 ? (
                <p className={styles.row}>
                  <span>Pickup</span>
                  <span>{rupees(booking.totalPrices.pickup)}</span>
                </p>
              ) : null}
              <p className={styles.row}>
                <span>Security deposit</span>
                <span>{rupees(booking.totalPrices.security)}</span>
              </p>
              <p className={styles.row}>
                <span>GST</span>
                <span>{gstPreview != null ? rupees(gstPreview) : "—"}</span>
              </p>
              <p className={styles.total}>
                <span>Total</span>
                <span>{rupees(booking.totalPrices.amount)}</span>
              </p>
            </div>
          </Section>

          {booking.payment ? (
            <Section title="Payment">
              <p className={styles.hitMeta}>
                {booking.payment.method} · {rupees(booking.payment.amount)}
              </p>
              {booking.payment.externalId ? <p className={styles.hitMeta}>{booking.payment.externalId}</p> : null}
            </Section>
          ) : null}

          {invoiceHref ? (
            <Section title="Invoice">
              <a className={styles.ghost} href={invoiceHref} target="_blank" rel="noopener noreferrer">
                Open
              </a>
            </Section>
          ) : null}
        </div>
      </div>

      <Section title="Status changes">
        {statusAudits.length === 0 ? (
          <p className={styles.hitMeta}>No status changes.</p>
        ) : (
          <ul className={styles.statusAuditList}>
            {statusAudits.map((audit) => (
              <li key={audit.id} className={styles.statusAuditRow}>
                <span className={styles.statusPill} data-status={audit.eventType}>
                  {audit.eventType}
                </span>
                <span className={styles.hitMeta}>{auditWhen(audit.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className={styles.eventsAction}>
        <Link className={styles.ghost} href={bookingAuditsHref(booking.id)}>
          Audit Events
        </Link>
      </div>
    </div>
  );
}
