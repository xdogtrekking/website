"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { getDownloadURL, ref } from "firebase/storage";
import {
  bookingFromData,
  bookingHandoverLabel,
  bookingDetailHref,
  bookingWhen,
  isBookingId,
  type BookingDoc,
  type BookingStatus,
} from "@/lib/bookings";
import { getFirebaseFirestore, getFirebaseStorage } from "@/lib/firebase";
import { RATE_RS_PER_KM } from "@/cart/quoteDelivery";
import { gstOnAmount, rentalAmountForDays, rupees } from "@/cart/rentalPrice";
import { buyPayableAmount } from "@/products/buyPrice";
import { useAccountStatus } from "@/components/account/accountStatus";
import { Icon } from "@/components/Icon";
import { useCatalog } from "@/products/CatalogProvider";
import { asBookingSection } from "./bookingSections";
import { CustomerBookingAuditTrail, loadBookingAuditTrail, type BookingAuditTrailData } from "./CustomerBookingAudits";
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
  buyAmount: number | null;
  photo: string;
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className={styles.section} id={id}>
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

function quotedGst(lines: LineView[], days: number | null, buy: boolean): number | null {
  if (lines.length === 0) return null;
  if (!buy && (days == null || days < 1)) return null;
  let total = 0;
  for (const line of lines) {
    const unit = buy ? line.buyAmount : rentalAmountForDays(line.dayPrices, days ?? 0);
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

/** Invoice PDF is written on confirm. Later statuses keep it; cancelled forfeits it. */
function canFetchInvoice(status: BookingStatus): boolean {
  return status === "confirmed" || status === "delivered" || status === "returned" || status === "completed";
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

/** Read-only customer booking desk. No status actions and no invoice generate. */
export function CustomerBookingDetail() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const rawSection = params.get("section");
  const section = asBookingSection(rawSection);
  const account = useAccountStatus();
  const catalog = useCatalog();
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "denied" | "error">("loading");
  const [booking, setBooking] = useState<BookingDoc | null>(null);
  const [customer, setCustomer] = useState<ChosenCustomer | null>(null);
  const [lines, setLines] = useState<LineView[]>([]);
  const [invoiceHref, setInvoiceHref] = useState<string | null>(null);
  const [trail, setTrail] = useState<BookingAuditTrailData | null>(null);
  const [message, setMessage] = useState("");
  const [openBreakdown, setOpenBreakdown] = useState(false);

  useEffect(() => {
    if (rawSection === "audit_events" && isBookingId(id)) {
      router.replace(bookingDetailHref(id, "events"));
      return;
    }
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
            buyAmount: product?.buyPrice ? buyPayableAmount(product.buyPrice) : null,
            photo: photo?.listingUrl || photo?.url || record?.ogImageUrl || "",
          } satisfies LineView;
        });
        const [chosen, invoice, nextTrail] = await Promise.all([
          loadCustomer(next.customerId),
          canFetchInvoice(next.status) ? invoiceUrl(invoiceStoragePath(next)) : Promise.resolve(null),
          loadBookingAuditTrail(next.id),
        ]);
        if (!alive) return;
        setBooking(next);
        setCustomer(chosen);
        setLines(nextLines);
        setInvoiceHref(invoice);
        setTrail(nextTrail);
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
  }, [account.ready, account.signedIn, account.customerId, catalog.combos, catalog.products, id, rawSection, router]);

  useEffect(() => {
    if (section === "breakdown") setOpenBreakdown(true);
  }, [section]);

  useEffect(() => {
    if (status !== "ready" || !section) return;
    const target = document.getElementById(section);
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [section, status, booking?.payment, invoiceHref]);

  if (!account.ready || status === "loading" || (status === "ready" && !trail)) {
    return <CustomerBookingHold id={id} />;
  }

  if (status !== "ready" || !booking) {
    return (
      <p className={styles.error} role="alert">
        {message}
      </p>
    );
  }

  const buy = booking.offer === "buy";
  const gstPreview = quotedGst(lines, buy ? null : booking.days, buy);
  return (
    <div className={styles.desk}>
      <CustomerBookingStatus
        bookingId={booking.id}
        type={booking.type}
        status={booking.status}
        paid={Boolean(booking.payment)}
        offer={booking.offer}
      />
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
          <Section id="dates" title="Dates">
            <div className={styles.dateCard}>
              <div className={styles.datePoint}>
                <span className={styles.dateLabel}>Delivery Time</span>
                <span className={`${styles.dateValue} ${styles.whenCell}`}>{bookingWhen(booking.deliveryDate)}</span>
              </div>
              {booking.offer === "rent" ? (
                <>
                  <span className={styles.dateJoin} aria-hidden="true">
                    →
                  </span>
                  <div className={styles.datePoint}>
                    <span className={styles.dateLabel}>Pickup Time</span>
                    <span className={`${styles.dateValue} ${styles.whenCell}`}>{bookingWhen(booking.pickupDate)}</span>
                  </div>
                </>
              ) : null}
            </div>
            {booking.handover ? <p className={styles.hitMeta}>{bookingHandoverLabel(booking.handover)}</p> : null}
          </Section>

          <Section id="customer" title="Customer">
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

          <Section id="products" title="Products">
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
          <section className={styles.section} id="breakdown">
            <button
              type="button"
              className={styles.breakdownToggle}
              aria-expanded={openBreakdown}
              aria-controls="booking-breakdown-panel"
              onClick={() => setOpenBreakdown((open) => !open)}
            >
              <span>Breakdown</span>
              <span className={styles.breakdownChevron} aria-hidden>
                <Icon name="chevron-down" size={18} />
              </span>
            </button>
            <div id="booking-breakdown-panel" className={styles.fold} data-open={openBreakdown ? "true" : "false"}>
              <div className={styles.foldInner}>
                {booking.offer === "rent" ? <p className={styles.breakdownDays}>{booking.days} days</p> : null}
                <ul className={styles.breakdownList}>
                  {lines.map((line) => {
                    if (booking.offer === "buy") {
                      const amount = line.buyAmount == null ? null : Math.round(line.buyAmount * line.qty * 100) / 100;
                      return (
                        <li key={line.key} className={styles.breakdownLine}>
                          <p className={styles.breakdownName}>{line.name}</p>
                          {amount != null && line.buyAmount != null ? (
                            <>
                              <p className={styles.hitMeta}>{rupees(line.buyAmount)} each</p>
                              <p className={styles.hitMeta}>
                                {rupees(line.buyAmount)} × {line.qty} = {rupees(amount)}
                              </p>
                            </>
                          ) : (
                            <p className={styles.hitMeta}>No buy price is set for this product.</p>
                          )}
                        </li>
                      );
                    }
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
                {booking.offer === "rent" ? (
                  <p className={styles.row}>
                    <span>Security deposit</span>
                    <span>{rupees(booking.totalPrices.security)}</span>
                  </p>
                ) : null}
                <p className={styles.row}>
                  <span>GST</span>
                  <span>{gstPreview != null ? rupees(gstPreview) : "—"}</span>
                </p>
                <p className={styles.row}>
                  <span>Delivery & Pickup</span>
                  <span>
                    {rupees(
                      booking.totalPrices.delivery + (booking.offer === "rent" ? booking.totalPrices.pickup : 0),
                    )}
                  </span>
                </p>
                {booking.handover === "home_delivery" && booking.km != null ? (
                  <p className={styles.hitMeta}>
                    {booking.offer === "buy"
                      ? `Delivery ${booking.km.toLocaleString("en-IN", { maximumFractionDigits: 1 })} km × ${RATE_RS_PER_KM}₹/km`
                      : `Delivery ${booking.km.toLocaleString("en-IN", { maximumFractionDigits: 1 })} km × ${RATE_RS_PER_KM}₹/km · Pickup ${booking.km.toLocaleString("en-IN", { maximumFractionDigits: 1 })} km × ${RATE_RS_PER_KM}₹/km`}
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          <Section id="total" title="Total">
            <p className={styles.total}>
              <span>Total</span>
              <span>{rupees(booking.totalPrices.amount)}</span>
            </p>
          </Section>

          {booking.payment ? (
            <Section id="payment" title="Payment">
              <p className={styles.hitMeta}>
                {booking.payment.method} · {rupees(booking.payment.amount)}
              </p>
              {booking.payment.externalId ? <p className={styles.hitMeta}>{booking.payment.externalId}</p> : null}
            </Section>
          ) : null}

          {invoiceHref ? (
            <Section id="invoice" title="Invoice">
              <a className={styles.ghost} href={invoiceHref} target="_blank" rel="noopener noreferrer">
                Open
              </a>
            </Section>
          ) : null}
        </div>
      </div>

      <Section id="events" title="Events">
        <CustomerBookingAuditTrail bookingId={booking.id} trail={trail ?? undefined} />
      </Section>
    </div>
  );
}
